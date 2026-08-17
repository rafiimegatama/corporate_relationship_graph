import { ApiError } from "./apiResponse";
import {
  ENTITY_TYPES,
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_RULES,
  type EntityType,
  type RelationshipType,
} from "./enums";

export function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError("VALIDATION_ERROR", `${field} is required.`);
  }
  return value.trim();
}

export function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new ApiError("VALIDATION_ERROR", "Expected a string value.");
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

export function requireEntityType(value: unknown): EntityType {
  if (typeof value !== "string" || !ENTITY_TYPES.includes(value as EntityType)) {
    throw new ApiError("VALIDATION_ERROR", `entityType must be one of: ${ENTITY_TYPES.join(", ")}.`);
  }
  return value as EntityType;
}

export function requireRelationshipType(value: unknown): RelationshipType {
  if (typeof value !== "string" || !RELATIONSHIP_TYPES.includes(value as RelationshipType)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      `relationshipType must be one of: ${RELATIONSHIP_TYPES.join(", ")}.`
    );
  }
  return value as RelationshipType;
}

export function requireDate(value: unknown, field: string): Date {
  if (typeof value !== "string" && !(value instanceof Date)) {
    throw new ApiError("VALIDATION_ERROR", `${field} is required and must be a date.`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("VALIDATION_ERROR", `${field} is not a valid date.`);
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
    throw new ApiError("VALIDATION_ERROR", "ownershipPercentage must be a number between 0 and 100.");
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
      `${params.relationshipType} does not allow a source entity of type ${params.sourceEntityType}. Allowed: ${rules.sourceTypes.join(", ")}.`
    );
  }
  if (!rules.targetTypes.includes(params.targetEntityType)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      `${params.relationshipType} does not allow a target entity of type ${params.targetEntityType}. Allowed: ${rules.targetTypes.join(", ")}.`
    );
  }
  if (params.ownershipPercentage !== undefined && !rules.ownershipPercentageAllowed) {
    throw new ApiError("VALIDATION_ERROR", `${params.relationshipType} does not use ownershipPercentage.`);
  }
  if (params.ownershipPercentage === undefined && rules.ownershipPercentageRequired) {
    throw new ApiError("VALIDATION_ERROR", `${params.relationshipType} requires ownershipPercentage.`);
  }
  if (params.effectiveTo && params.effectiveTo < params.effectiveFrom) {
    throw new ApiError("VALIDATION_ERROR", "effectiveTo must be on or after effectiveFrom.");
  }
}
