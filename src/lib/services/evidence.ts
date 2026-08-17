import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { writeAuditLog } from "./audit";

export interface AddEvidenceInput {
  documentReference?: string;
  documentType?: string;
  documentNumber?: string;
  documentDate?: Date;
  pageNumber?: number;
  externalSystem?: string;
  externalDocumentId?: string;
  externalUrl?: string;
  notes?: string;
}

// References an external document/RAG system rather than storing a file
// (CLAUDE.md §2/§4 — this app must not build a second document repository).
export async function addEvidence(relationshipId: string, input: AddEvidenceInput, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const relationship = await tx.relationship.findUnique({ where: { id: relationshipId } });
    if (!relationship) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);

    const evidence = await tx.evidence.create({
      data: {
        relationshipId,
        documentReference: input.documentReference,
        documentType: input.documentType,
        documentNumber: input.documentNumber,
        documentDate: input.documentDate,
        pageNumber: input.pageNumber,
        externalSystem: input.externalSystem,
        externalDocumentId: input.externalDocumentId,
        externalUrl: input.externalUrl,
        notes: input.notes,
        createdBy: actorUserId,
      },
    });
    await writeAuditLog(tx, {
      entityType: "EVIDENCE",
      entityId: evidence.id,
      action: "EVIDENCE_ADDED",
      userId: actorUserId,
      newValue: evidence,
      reason: `Dilampirkan ke hubungan ${relationshipId}.`,
    });
    return evidence;
  });
}

export async function verifyEvidence(id: string, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.evidence.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Bukti tidak ditemukan.", 404);
    if (before.verificationStatus === "VERIFIED") {
      throw new ApiError("INVALID_STATE", "Bukti sudah terverifikasi.", 409);
    }
    const after = await tx.evidence.update({
      where: { id },
      data: { verificationStatus: "VERIFIED", verifiedBy: actorUserId, verifiedAt: new Date() },
    });
    await writeAuditLog(tx, {
      entityType: "EVIDENCE",
      entityId: id,
      action: "EVIDENCE_VERIFIED",
      userId: actorUserId,
      previousValue: { verificationStatus: before.verificationStatus },
      newValue: { verificationStatus: after.verificationStatus },
    });
    return after;
  });
}

export async function rejectEvidence(id: string, reason: string, actorUserId: string) {
  if (!reason || reason.trim().length === 0) {
    throw new ApiError("VALIDATION_ERROR", "Alasan wajib diisi untuk menolak bukti.");
  }
  return prisma.$transaction(async (tx) => {
    const before = await tx.evidence.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Bukti tidak ditemukan.", 404);
    const after = await tx.evidence.update({
      where: { id },
      data: { verificationStatus: "REJECTED", verifiedBy: actorUserId, verifiedAt: new Date() },
    });
    await writeAuditLog(tx, {
      entityType: "EVIDENCE",
      entityId: id,
      action: "EVIDENCE_REJECTED",
      userId: actorUserId,
      previousValue: { verificationStatus: before.verificationStatus },
      newValue: { verificationStatus: after.verificationStatus },
      reason,
    });
    return after;
  });
}

export async function listEvidenceForRelationship(relationshipId: string) {
  return prisma.evidence.findMany({ where: { relationshipId }, orderBy: { createdAt: "desc" } });
}

export interface ListEvidenceParams {
  verificationStatus?: string;
  limit?: number;
  offset?: number;
}

// The global Evidence queue (Section 19) — every row includes its owning
// relationship's source/target so the list is navigable without a second
// lookup.
export async function listAllEvidence(params: ListEvidenceParams = {}) {
  const limit = Math.min(params.limit ?? 100, 300);
  const offset = params.offset ?? 0;
  const where = params.verificationStatus ? { verificationStatus: params.verificationStatus } : {};
  const [items, total] = await Promise.all([
    prisma.evidence.findMany({
      where,
      include: { relationship: { include: { source: true, target: true } } },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.evidence.count({ where }),
  ]);
  return { items, total, limit, offset };
}

// Evidence page (Section 19) and entity detail "Evidence" tab both need
// "every evidence row touching this entity, across all its relationships"
// — one query, not reimplemented per screen.
export async function getEvidenceForEntity(entityId: string) {
  return prisma.evidence.findMany({
    where: { relationship: { OR: [{ sourceEntityId: entityId }, { targetEntityId: entityId }] } },
    include: { relationship: { include: { source: true, target: true } } },
    orderBy: { createdAt: "desc" },
  });
}
