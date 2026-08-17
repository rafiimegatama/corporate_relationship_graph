import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { writeAuditLog } from "./audit";
import type { EntityType, EntityStatus } from "../enums";

export interface CreateEntityInput {
  entityType: EntityType;
  displayName: string;
  legalName?: string;
  identityNumber?: string;
  externalSystem?: string;
  externalEntityId?: string;
  externalUrl?: string;
  notes?: string;
}

export async function createEntity(input: CreateEntityInput, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const entity = await tx.entity.create({
      data: {
        entityType: input.entityType,
        displayName: input.displayName,
        legalName: input.legalName ?? null,
        identityNumber: input.identityNumber ?? null,
        externalSystem: input.externalSystem ?? null,
        externalEntityId: input.externalEntityId ?? null,
        externalUrl: input.externalUrl ?? null,
        notes: input.notes ?? null,
        createdBy: actorUserId,
      },
    });
    await writeAuditLog(tx, {
      entityType: "ENTITY",
      entityId: entity.id,
      action: "ENTITY_CREATED",
      userId: actorUserId,
      newValue: entity,
    });
    return entity;
  });
}

export interface UpdateEntityInput {
  displayName?: string;
  legalName?: string | null;
  identityNumber?: string | null;
  status?: Extract<EntityStatus, "ACTIVE" | "INACTIVE">;
  externalSystem?: string | null;
  externalEntityId?: string | null;
  externalUrl?: string | null;
  notes?: string | null;
}

// Deliberately cannot set status to MERGED here — merging is a distinct,
// higher-consequence action with its own audit trail (see merge.ts /
// Section 22). This function only handles ordinary field edits and the
// ACTIVE <-> INACTIVE toggle.
export async function updateEntity(id: string, input: UpdateEntityInput, actorUserId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.entity.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Entitas tidak ditemukan.", 404);
    if (before.status === "MERGED") {
      throw new ApiError("INVALID_STATE", "Tidak dapat mengubah entitas yang sudah digabungkan; ubah entitas utamanya.", 409);
    }
    const after = await tx.entity.update({
      where: { id },
      data: {
        displayName: input.displayName,
        legalName: input.legalName,
        identityNumber: input.identityNumber,
        status: input.status,
        externalSystem: input.externalSystem,
        externalEntityId: input.externalEntityId,
        externalUrl: input.externalUrl,
        notes: input.notes,
      },
    });
    await writeAuditLog(tx, {
      entityType: "ENTITY",
      entityId: id,
      action: "ENTITY_UPDATED",
      userId: actorUserId,
      previousValue: before,
      newValue: after,
    });
    return after;
  });
}

export async function findEntity(id: string) {
  const entity = await prisma.entity.findUnique({ where: { id } });
  if (!entity) throw new ApiError("NOT_FOUND", "Entitas tidak ditemukan.", 404);
  return entity;
}

export interface SearchEntitiesParams {
  search?: string;
  entityType?: EntityType;
  status?: EntityStatus;
  limit?: number;
  offset?: number;
}

export async function searchEntities(params: SearchEntitiesParams) {
  const limit = Math.min(params.limit ?? 50, 200);
  const offset = params.offset ?? 0;
  const where = {
    entityType: params.entityType,
    status: params.status,
    ...(params.search
      ? {
          OR: [
            { displayName: { contains: params.search, mode: "insensitive" as const } },
            { legalName: { contains: params.search, mode: "insensitive" as const } },
            { identityNumber: { contains: params.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.entity.findMany({
      where,
      orderBy: { displayName: "asc" },
      take: limit,
      skip: offset,
      // P0 Entity Search spec: results should show a relationship count
      // when available. One _count select, no extra query per row.
      include: { _count: { select: { relationshipsAsSource: true, relationshipsAsTarget: true } } },
    }),
    prisma.entity.count({ where }),
  ]);
  const items = rows.map(({ _count, ...entity }) => ({
    ...entity,
    relationshipCount: _count.relationshipsAsSource + _count.relationshipsAsTarget,
  }));
  return { items, total, limit, offset };
}

// Levenshtein edit distance — small, dependency-free, sufficient for MVP
// duplicate suggestions (Section 22). Not a fuzzy-matching library because
// the only consumer is a short candidate list already narrowed by a DB
// query, not the whole table.
function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();
}

// Human-reviewed suggestion only (Section 22) — never auto-merges. Returns
// entities whose normalized display name is a near-match by edit-distance
// ratio, narrowed first by a trigram-free DB substring query on the first
// significant word so this stays cheap without a pg_trgm extension
// dependency.
export async function findPossibleDuplicates(displayName: string, excludeId?: string) {
  const normalized = normalizeName(displayName);
  const firstWord = normalized.split(" ")[0];
  if (!firstWord || firstWord.length < 2) return [];

  const candidates = await prisma.entity.findMany({
    where: {
      id: excludeId ? { not: excludeId } : undefined,
      status: { not: "MERGED" },
      displayName: { contains: firstWord, mode: "insensitive" },
    },
    take: 25,
  });

  return candidates
    .map((candidate) => {
      const candidateNormalized = normalizeName(candidate.displayName);
      const distance = levenshtein(normalized, candidateNormalized);
      const maxLen = Math.max(normalized.length, candidateNormalized.length, 1);
      const similarity = 1 - distance / maxLen;
      return { entity: candidate, similarity };
    })
    .filter((c) => c.similarity >= 0.6)
    .sort((a, b) => b.similarity - a.similarity);
}
