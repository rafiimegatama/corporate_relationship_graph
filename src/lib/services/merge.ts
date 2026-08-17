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
    throw new ApiError("VALIDATION_ERROR", "Cannot merge an entity into itself.");
  }

  return prisma.$transaction(async (tx) => {
    const [survivor, merged] = await Promise.all([
      tx.entity.findUnique({ where: { id: survivingEntityId } }),
      tx.entity.findUnique({ where: { id: mergedEntityId } }),
    ]);
    if (!survivor) throw new ApiError("NOT_FOUND", "Surviving entity not found.", 404);
    if (!merged) throw new ApiError("NOT_FOUND", "Entity to merge not found.", 404);
    if (survivor.status === "MERGED") {
      throw new ApiError("INVALID_STATE", "Surviving entity is itself merged into another entity.", 409);
    }
    if (merged.status === "MERGED") {
      throw new ApiError("INVALID_STATE", "This entity has already been merged.", 409);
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
