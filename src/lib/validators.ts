import { ApiError } from "./apiResponse";
import {
  ENTITY_TYPES,
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_RULES,
  type EntityType,
  type RelationshipType,
} from "./enums";

// Error messages are Indonesian (P0 Step 13) — field/enum names inside them
// stay in English since they're API contract identifiers, not display text
// (Step 3: don't change API field names/internal identifiers).

export function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError("VALIDATION_ERROR", `${field} wajib diisi.`);
  }
  return value.trim();
}

export function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new ApiError("VALIDATION_ERROR", "Nilai harus berupa teks.");
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

export function requireEntityType(value: unknown): EntityType {
  if (typeof value !== "string" || !ENTITY_TYPES.includes(value as EntityType)) {
    throw new ApiError("VALIDATION_ERROR", `entityType harus salah satu dari: ${ENTITY_TYPES.join(", ")}.`);
  }
  return value as EntityType;
}

export function requireRelationshipType(value: unknown): RelationshipType {
  if (typeof value !== "string" || !RELATIONSHIP_TYPES.includes(value as RelationshipType)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      `relationshipType harus salah satu dari: ${RELATIONSHIP_TYPES.join(", ")}.`
    );
  }
  return value as RelationshipType;
}

export function requireDate(value: unknown, field: string): Date {
  if (typeof value !== "string" && !(value instanceof Date)) {
    throw new ApiError("VALIDATION_ERROR", `${field} wajib diisi dan harus berupa tanggal.`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("VALIDATION_ERROR", `${field} bukan tanggal yang valid.`);
  }
  return date;
}

export function optionalDate(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return requireDate(value, field);
}

export function optionalOwnershipPercentage(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const num = typeof value === "number" ? value : parseFloat(String(value));
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    throw new ApiError("VALIDATION_ERROR", "ownershipPercentage harus berupa angka antara 0 dan 100.");
  }
  return num;
}

// Cross-field relationship semantics from docs/RELATIONSHIP_SEMANTICS.md —
// app-layer validation with a specific, actionable error message. The DB
// CHECK constraints (relationship_ownership_percentage_type_check etc.) are
// the same rule enforced again at the database boundary, in case a future
// code path bypasses this function.
export function validateRelationshipSemantics(params: {
  relationshipType: RelationshipType;
  sourceEntityType: EntityType;
  targetEntityType: EntityType;
  ownershipPercentage: number | undefined;
  effectiveFrom: Date;
  effectiveTo: Date | undefined;
}): void {
  const rules = RELATIONSHIP_TYPE_RULES[params.relationshipType];

  if (!rules.sourceTypes.includes(params.sourceEntityType)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      `${params.relationshipType} tidak mengizinkan entitas asal berjenis ${params.sourceEntityType}. Jenis yang diizinkan: ${rules.sourceTypes.join(", ")}.`
    );
  }
  if (!rules.targetTypes.includes(params.targetEntityType)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      `${params.relationshipType} tidak mengizinkan entitas tujuan berjenis ${params.targetEntityType}. Jenis yang diizinkan: ${rules.targetTypes.join(", ")}.`
    );
  }
  if (params.ownershipPercentage !== undefined && !rules.ownershipPercentageAllowed) {
    throw new ApiError("VALIDATION_ERROR", `${params.relationshipType} tidak menggunakan ownershipPercentage.`);
  }
  if (params.ownershipPercentage === undefined && rules.ownershipPercentageRequired) {
    throw new ApiError("VALIDATION_ERROR", `${params.relationshipType} memerlukan ownershipPercentage.`);
  }
  if (params.effectiveTo && params.effectiveTo < params.effectiveFrom) {
    throw new ApiError("VALIDATION_ERROR", "effectiveTo harus sama dengan atau setelah effectiveFrom.");
  }
}
