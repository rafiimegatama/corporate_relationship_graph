import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { writeAuditLog } from "./audit";

// Human-controlled entity merge (Section 22). Deliberately does NOT rewrite
// or repoint the merged-away entity's existing relationships/evidence — it
// only flips a status + pointer. Rationale (documented in
// docs/DOMAIN_MODEL.md): repointing would mean silently mutating historical
// relationship rows (their source/target FK) to point at a different
// entity, which conflicts with the append/history-first principle
// (CLAUDE.md §5) the same way a destructive UPDATE on a relationship's
// percentage would. If a relationship should carry forward onto the
// surviving entity, staff re-declare it there (a new, evidenced,
// human-verified row) rather than having the merge implicitly reassign it.
export async function mergeEntities(
  survivingEntityId: string,
  mergedEntityId: string,
  reason: string,
  actorUserId: string
) {
  if (survivingEntityId === mergedEntityId) {
    throw new ApiError("VALIDATION_ERROR", "Entitas tidak dapat digabungkan ke dirinya sendiri.");
  }

  return prisma.$transaction(async (tx) => {
    const [survivor, merged] = await Promise.all([
      tx.entity.findUnique({ where: { id: survivingEntityId } }),
      tx.entity.findUnique({ where: { id: mergedEntityId } }),
    ]);
    if (!survivor) throw new ApiError("NOT_FOUND", "Entitas utama tidak ditemukan.", 404);
    if (!merged) throw new ApiError("NOT_FOUND", "Entitas yang akan digabungkan tidak ditemukan.", 404);
    if (survivor.status === "MERGED") {
      throw new ApiError("INVALID_STATE", "Entitas utama telah digabungkan ke entitas lain.", 409);
    }
    if (merged.status === "MERGED") {
      throw new ApiError("INVALID_STATE", "Entitas ini sudah pernah digabungkan sebelumnya.", 409);
    }

    const updated = await tx.entity.update({
      where: { id: mergedEntityId },
      data: { status: "MERGED", mergedIntoEntityId: survivingEntityId },
    });

    await writeAuditLog(tx, {
      entityType: "ENTITY",
      entityId: mergedEntityId,
      action: "ENTITY_MERGED",
      userId: actorUserId,
      previousValue: { status: merged.status, mergedIntoEntityId: merged.mergedIntoEntityId },
      newValue: { status: updated.status, mergedIntoEntityId: updated.mergedIntoEntityId },
      reason,
    });

    return { survivor, merged: updated };
  });
}
