// Canonical "enum-like" string values. Must stay in sync with the CHECK
// constraints in prisma/migrations/20260817000000_init/migration.sql — that
// migration is the authoritative constraint; this file is the app-level
// mirror used for validation and UI labels.

export const ENTITY_TYPES = [
  "PERSON",
  "COMPANY",
  "LEGAL_ENTITY",
  "ORGANIZATION",
  "FOUNDATION",
  "ASSOCIATION",
  "TRUST",
  "OTHER",
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const ENTITY_STATUSES = ["ACTIVE", "INACTIVE", "MERGED"] as const;
export type EntityStatus = (typeof ENTITY_STATUSES)[number];

export const RELATIONSHIP_TYPES = [
  "SHAREHOLDER_OF",
  "DIRECTOR_OF",
  "COMMISSIONER_OF",
  "REPRESENTS",
  "BENEFICIAL_OWNER_OF",
  "RELATED_TO",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const RELATIONSHIP_STATUSES = [
  "UNVERIFIED",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUPERSEDED",
] as const;
export type RelationshipStatus = (typeof RELATIONSHIP_STATUSES)[number];

export const EVIDENCE_VERIFICATION_STATUSES = ["UNVERIFIED", "VERIFIED", "REJECTED"] as const;
export type EvidenceVerificationStatus = (typeof EVIDENCE_VERIFICATION_STATUSES)[number];

export const STAFF_ROLES = ["VIEWER", "EDITOR", "VERIFIER", "ADMIN"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

export const AUDIT_ENTITY_TYPES = ["ENTITY", "RELATIONSHIP", "EVIDENCE", "STAFF"] as const;
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export const AUDIT_ACTIONS = [
  "ENTITY_CREATED",
  "ENTITY_UPDATED",
  "ENTITY_MERGED",
  "RELATIONSHIP_CREATED",
  "RELATIONSHIP_UPDATED",
  "RELATIONSHIP_VERIFIED",
  "RELATIONSHIP_REJECTED",
  "RELATIONSHIP_SUPERSEDED",
  "EVIDENCE_ADDED",
  "EVIDENCE_VERIFIED",
  "EVIDENCE_REJECTED",
  "STAFF_CREATED",
  "STAFF_UPDATED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// docs/RELATIONSHIP_SEMANTICS.md — per-type rule table, single source of
// truth for both validation and UI. Do not hardcode these booleans
// elsewhere.
export interface RelationshipTypeRules {
  sourceTypes: EntityType[];
  targetTypes: EntityType[];
  ownershipPercentageAllowed: boolean;
  ownershipPercentageRequired: boolean;
  evidenceRequiredForVerification: boolean;
  allowsConcurrentSamePair: boolean;
  ownershipTraversalParticipant: boolean;
  transitive: boolean;
}

const CORPORATE_TARGETS: EntityType[] = ["COMPANY", "LEGAL_ENTITY", "ORGANIZATION"];
const ANY_ACTOR: EntityType[] = [...ENTITY_TYPES];

export const RELATIONSHIP_TYPE_RULES: Record<RelationshipType, RelationshipTypeRules> = {
  SHAREHOLDER_OF: {
    sourceTypes: ["PERSON", "COMPANY", "LEGAL_ENTITY", "ORGANIZATION", "TRUST", "FOUNDATION"],
    targetTypes: CORPORATE_TARGETS,
    ownershipPercentageAllowed: true,
    ownershipPercentageRequired: true,
    evidenceRequiredForVerification: true,
    allowsConcurrentSamePair: false,
    ownershipTraversalParticipant: true,
    transitive: true,
  },
  DIRECTOR_OF: {
    sourceTypes: ["PERSON"],
    targetTypes: CORPORATE_TARGETS,
    ownershipPercentageAllowed: false,
    ownershipPercentageRequired: false,
    evidenceRequiredForVerification: true,
    allowsConcurrentSamePair: false,
    ownershipTraversalParticipant: false,
    transitive: false,
  },
  COMMISSIONER_OF: {
    sourceTypes: ["PERSON"],
    targetTypes: CORPORATE_TARGETS,
    ownershipPercentageAllowed: false,
    ownershipPercentageRequired: false,
    evidenceRequiredForVerification: true,
    allowsConcurrentSamePair: false,
    ownershipTraversalParticipant: false,
    transitive: false,
  },
  REPRESENTS: {
    sourceTypes: ["PERSON"],
    targetTypes: ANY_ACTOR,
    ownershipPercentageAllowed: false,
    ownershipPercentageRequired: false,
    evidenceRequiredForVerification: true,
    allowsConcurrentSamePair: true,
    ownershipTraversalParticipant: false,
    transitive: false,
  },
  BENEFICIAL_OWNER_OF: {
    sourceTypes: ["PERSON"],
    targetTypes: CORPORATE_TARGETS,
    ownershipPercentageAllowed: true,
    ownershipPercentageRequired: false,
    evidenceRequiredForVerification: true,
    allowsConcurrentSamePair: false,
    // Deliberately NOT a traversal input — this is the verified/declared
    // overlay fact, not a chain link. Counting it in automatic traversal
    // alongside SHAREHOLDER_OF would double-count the same stake once
    // declared. See docs/OWNERSHIP_CALCULATION.md.
    ownershipTraversalParticipant: false,
    transitive: false,
  },
  RELATED_TO: {
    sourceTypes: ANY_ACTOR,
    targetTypes: ANY_ACTOR,
    ownershipPercentageAllowed: false,
    ownershipPercentageRequired: false,
    evidenceRequiredForVerification: false,
    allowsConcurrentSamePair: true,
    ownershipTraversalParticipant: false,
    transitive: false,
  },
};
