import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { writeAuditLog } from "./audit";
import { RELATIONSHIP_TYPE_RULES, type RelationshipType, type RelationshipStatus } from "../enums";
import { validateRelationshipSemantics } from "../validators";

async function loadEntityOrThrow(id: string, label: "source" | "target") {
  const entity = await prisma.entity.findUnique({ where: { id } });
  if (!entity) throw new ApiError("NOT_FOUND", `Entitas ${label === "source" ? "asal" : "tujuan"} tidak ditemukan.`, 404);
  if (entity.status === "MERGED") {
    throw new ApiError(
      "INVALID_STATE",
      `Entitas ${label === "source" ? "asal" : "tujuan"} telah digabungkan ke entitas lain (${entity.mergedIntoEntityId}). Gunakan entitas utamanya.`,
      409
    );
  }
  return entity;
}

function translateUniqueViolation(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    throw new ApiError(
      "CONFLICT",
      "Hubungan jenis ini yang masih terbuka (belum digantikan) sudah ada antara kedua entitas ini. Gunakan fitur Catat Perubahan, bukan membuat hubungan duplikat.",
      409
    );
  }
  throw err;
}

export interface CreateRelationshipInput {
  sourceEntityId: string;
  targetEntityId: string;
  relationshipType: RelationshipType;
  ownershipPercentage?: number;
  effectiveFrom: Date;
  effectiveTo?: Date;
  notes?: string;
}

export async function createRelationship(input: CreateRelationshipInput, actorUserId: string) {
  const [source, target] = await Promise.all([
    loadEntityOrThrow(input.sourceEntityId, "source"),
    loadEntityOrThrow(input.targetEntityId, "target"),
  ]);

  validateRelationshipSemantics({
    relationshipType: input.relationshipType,
    sourceEntityType: source.entityType as any,
    targetEntityType: target.entityType as any,
    ownershipPercentage: input.ownershipPercentage,
    effectiveFrom: input.effectiveFrom,
    effectiveTo: input.effectiveTo,
  });

  try {
    return await prisma.$transaction(async (tx) => {
      const relationship = await tx.relationship.create({
        data: {
          sourceEntityId: input.sourceEntityId,
          targetEntityId: input.targetEntityId,
          relationshipType: input.relationshipType,
          ownershipPercentage: input.ownershipPercentage,
          effectiveFrom: input.effectiveFrom,
          effectiveTo: input.effectiveTo,
          notes: input.notes,
          createdBy: actorUserId,
        },
      });
      await writeAuditLog(tx, {
        entityType: "RELATIONSHIP",
        entityId: relationship.id,
        action: "RELATIONSHIP_CREATED",
        userId: actorUserId,
        newValue: relationship,
      });
      return relationship;
    });
  } catch (err) {
    translateUniqueViolation(err);
  }
}

export interface UpdateRelationshipInput {
  ownershipPercentage?: number | null;
  effectiveFrom?: Date;
  effectiveTo?: Date | null;
  notes?: string | null;
}

// Only UNVERIFIED/UNDER_REVIEW drafts may be edited directly — a VERIFIED
// fact is changed via supersedeRelationship() instead (append/history-first,
// CLAUDE.md §5.1), and REJECTED/SUPERSEDED rows are permanently historical.
export async function updateRelationship(id: string, input: UpdateRelationshipInput, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.relationship.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
    if (before.status !== "UNVERIFIED" && before.status !== "UNDER_REVIEW") {
      throw new ApiError(
        "INVALID_STATE",
        `Hubungan berstatus ${before.status} tidak dapat diubah langsung. Fakta yang sudah terverifikasi diubah melalui fitur Catat Perubahan.`,
        409
      );
    }
    const [source, target] = await Promise.all([
      tx.entity.findUniqueOrThrow({ where: { id: before.sourceEntityId } }),
      tx.entity.findUniqueOrThrow({ where: { id: before.targetEntityId } }),
    ]);

    const effectiveFrom = input.effectiveFrom ?? before.effectiveFrom;
    const effectiveTo = input.effectiveTo === undefined ? before.effectiveTo : input.effectiveTo;
    const ownershipPercentage =
      input.ownershipPercentage === undefined
        ? before.ownershipPercentage
          ? Number(before.ownershipPercentage)
          : undefined
        : input.ownershipPercentage ?? undefined;

    validateRelationshipSemantics({
      relationshipType: before.relationshipType as RelationshipType,
      sourceEntityType: source.entityType as any,
      targetEntityType: target.entityType as any,
      ownershipPercentage,
      effectiveFrom,
      effectiveTo: effectiveTo ?? undefined,
    });

    const after = await tx.relationship.update({
      where: { id },
      data: { ownershipPercentage, effectiveFrom, effectiveTo, notes: input.notes },
    });
    await writeAuditLog(tx, {
      entityType: "RELATIONSHIP",
      entityId: id,
      action: "RELATIONSHIP_UPDATED",
      userId: actorUserId,
      previousValue: before,
      newValue: after,
    });
    return after;
  });
}

export async function markUnderReview(id: string, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.relationship.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
    if (before.status !== "UNVERIFIED") {
      throw new ApiError("INVALID_STATE", `Tidak dapat memulai tinjauan dari status ${before.status}.`, 409);
    }
    const after = await tx.relationship.update({ where: { id }, data: { status: "UNDER_REVIEW" } });
    await writeAuditLog(tx, {
      entityType: "RELATIONSHIP",
      entityId: id,
      action: "RELATIONSHIP_UPDATED",
      userId: actorUserId,
      previousValue: { status: before.status },
      newValue: { status: after.status },
      reason: "Ditandai sedang ditinjau.",
    });
    return after;
  });
}

export async function verifyRelationship(id: string, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.relationship.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
    if (before.status !== "UNVERIFIED" && before.status !== "UNDER_REVIEW") {
      throw new ApiError("INVALID_STATE", `Hubungan berstatus ${before.status} tidak dapat diverifikasi.`, 409);
    }

    const rules = RELATIONSHIP_TYPE_RULES[before.relationshipType as RelationshipType];
    if (rules.evidenceRequiredForVerification) {
      const verifiedEvidenceCount = await tx.evidence.count({
        where: { relationshipId: id, verificationStatus: "VERIFIED" },
      });
      if (verifiedEvidenceCount === 0) {
        throw new ApiError(
          "EVIDENCE_REQUIRED",
          `${before.relationshipType} memerlukan minimal satu bukti pendukung yang sudah Terverifikasi sebelum dapat diverifikasi.`
        );
      }
    }

    const after = await tx.relationship.update({
      where: { id },
      data: { status: "VERIFIED", verifiedBy: actorUserId, verifiedAt: new Date() },
    });
    await writeAuditLog(tx, {
      entityType: "RELATIONSHIP",
      entityId: id,
      action: "RELATIONSHIP_VERIFIED",
      userId: actorUserId,
      previousValue: { status: before.status },
      newValue: { status: after.status, verifiedBy: after.verifiedBy, verifiedAt: after.verifiedAt },
    });
    return after;
  });
}

export async function rejectRelationship(id: string, reason: string, actorUserId: string) {
  if (!reason || reason.trim().length === 0) {
    throw new ApiError("VALIDATION_ERROR", "Alasan wajib diisi untuk menolak hubungan.");
  }
  return prisma.$transaction(async (tx) => {
    const before = await tx.relationship.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
    if (before.status !== "UNVERIFIED" && before.status !== "UNDER_REVIEW") {
      throw new ApiError("INVALID_STATE", `Hubungan berstatus ${before.status} tidak dapat ditolak.`, 409);
    }
    const after = await tx.relationship.update({
      where: { id },
      data: { status: "REJECTED", rejectedReason: reason, verifiedBy: actorUserId, verifiedAt: new Date() },
    });
    await writeAuditLog(tx, {
      entityType: "RELATIONSHIP",
      entityId: id,
      action: "RELATIONSHIP_REJECTED",
      userId: actorUserId,
      previousValue: { status: before.status },
      newValue: { status: after.status },
      reason,
    });
    return after;
  });
}

export interface SupersedeRelationshipInput {
  ownershipPercentage?: number;
  effectiveFrom: Date;
  notes?: string;
}

// Only a VERIFIED relationship may be superseded — an unverified draft is
// simply edited or rejected instead (Section 6 "supersedes old
// relationship" applies to established legal facts, not drafts). Source,
// target, and relationshipType are inherited from the old row and not
// overridable here: a structurally different relationship is a new
// relationship, not a supersession of this one.
export async function supersedeRelationship(oldId: string, input: SupersedeRelationshipInput, actorUserId: string) {
  const old = await prisma.relationship.findUnique({ where: { id: oldId } });
  if (!old) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
  if (old.status !== "VERIFIED") {
    throw new ApiError("INVALID_STATE", "Hanya hubungan berstatus Terverifikasi yang dapat dicatat perubahannya.", 409);
  }
  if (input.effectiveFrom < old.effectiveFrom) {
    throw new ApiError("VALIDATION_ERROR", "effectiveFrom pada hubungan baru tidak boleh lebih awal dari effectiveFrom hubungan yang digantikan.");
  }

  const [source, target] = await Promise.all([
    prisma.entity.findUniqueOrThrow({ where: { id: old.sourceEntityId } }),
    prisma.entity.findUniqueOrThrow({ where: { id: old.targetEntityId } }),
  ]);

  const ownershipPercentage = input.ownershipPercentage ?? (old.ownershipPercentage ? Number(old.ownershipPercentage) : undefined);
  validateRelationshipSemantics({
    relationshipType: old.relationshipType as RelationshipType,
    sourceEntityType: source.entityType as any,
    targetEntityType: target.entityType as any,
    ownershipPercentage,
    effectiveFrom: input.effectiveFrom,
    effectiveTo: undefined,
  });

  try {
    return await prisma.$transaction(async (tx) => {
      const closedEffectiveTo = old.effectiveTo && old.effectiveTo < input.effectiveFrom ? old.effectiveTo : input.effectiveFrom;
      const closedOld = await tx.relationship.update({
        where: { id: oldId },
        data: { status: "SUPERSEDED", effectiveTo: closedEffectiveTo },
      });

      const created = await tx.relationship.create({
        data: {
          sourceEntityId: old.sourceEntityId,
          targetEntityId: old.targetEntityId,
          relationshipType: old.relationshipType,
          ownershipPercentage,
          effectiveFrom: input.effectiveFrom,
          notes: input.notes,
          createdBy: actorUserId,
          supersedesRelationshipId: oldId,
        },
      });

      await writeAuditLog(tx, {
        entityType: "RELATIONSHIP",
        entityId: oldId,
        action: "RELATIONSHIP_SUPERSEDED",
        userId: actorUserId,
        previousValue: old,
        newValue: closedOld,
        reason: `Digantikan oleh hubungan ${created.id}.`,
      });
      await writeAuditLog(tx, {
        entityType: "RELATIONSHIP",
        entityId: created.id,
        action: "RELATIONSHIP_CREATED",
        userId: actorUserId,
        newValue: created,
        reason: `Menggantikan hubungan ${oldId}.`,
      });

      return { old: closedOld, new: created };
    });
  } catch (err) {
    translateUniqueViolation(err);
  }
}

export async function getRelationship(id: string) {
  const relationship = await prisma.relationship.findUnique({
    where: { id },
    include: { source: true, target: true, evidence: true, supersedes: true, supersededBy: true },
  });
  if (!relationship) throw new ApiError("NOT_FOUND", "Hubungan tidak ditemukan.", 404);
  return relationship;
}

export interface FindRelationshipsParams {
  entityId?: string;
  relationshipType?: RelationshipType;
  status?: RelationshipStatus;
  asOfDate?: Date;
  includeHistory?: boolean;
  limit?: number;
  offset?: number;
}

// The one query path every relationship-listing screen (entity detail,
// relationship search, graph data source) should call — keeps the
// temporal + "current status" filtering logic in one place.
export async function findRelationships(params: FindRelationshipsParams) {
  const limit = Math.min(params.limit ?? 100, 500);
  const offset = params.offset ?? 0;
  const asOfDate = params.asOfDate ?? new Date();

  const conditions: Prisma.RelationshipWhereInput[] = [];
  if (params.entityId) {
    conditions.push({ OR: [{ sourceEntityId: params.entityId }, { targetEntityId: params.entityId }] });
  }
  if (params.relationshipType) conditions.push({ relationshipType: params.relationshipType });
  if (params.status) {
    conditions.push({ status: params.status });
  } else if (!params.includeHistory) {
    conditions.push({ status: { notIn: ["REJECTED", "SUPERSEDED"] } });
  }
  if (!params.includeHistory) {
    conditions.push({
      effectiveFrom: { lte: asOfDate },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: asOfDate } }],
    });
  }

  const where: Prisma.RelationshipWhereInput = { AND: conditions };
  const [items, total] = await Promise.all([
    prisma.relationship.findMany({
      where,
      include: { source: true, target: true },
      orderBy: { effectiveFrom: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.relationship.count({ where }),
  ]);
  return { items, total, limit, offset, asOfDate };
}

// Full timeline for an entity detail page's "History" tab: every
// relationship (any status/date) touching this entity, plus the audit
// trail for the entity itself and for those relationships.
export async function getEntityHistory(entityId: string) {
  const relationships = await prisma.relationship.findMany({
    where: { OR: [{ sourceEntityId: entityId }, { targetEntityId: entityId }] },
    include: { source: true, target: true },
    orderBy: { effectiveFrom: "asc" },
  });
  const relationshipIds = relationships.map((r) => r.id);
  const auditEntries = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityType: "ENTITY", entityId },
        { entityType: "RELATIONSHIP", entityId: { in: relationshipIds } },
      ],
    },
    orderBy: { occurredAt: "desc" },
  });
  return { relationships, auditEntries };
}
