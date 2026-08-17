# Domain Model

Canonical schema: `prisma/schema.prisma`. CHECK constraints and triggers not expressible in Prisma
live in `prisma/migrations/20260817000000_init/migration.sql` — that migration is the
authoritative constraint definition; this document and the Prisma schema comments are the
human-readable mirror.

## Entity

A person, company, or other legal/organizational actor.

| Field | Notes |
|---|---|
| `entityType` | `PERSON \| COMPANY \| LEGAL_ENTITY \| ORGANIZATION \| FOUNDATION \| ASSOCIATION \| TRUST \| OTHER` |
| `displayName` / `legalName` | Display name required; legal name optional (formal registered name) |
| `status` | `ACTIVE \| INACTIVE \| MERGED` |
| `identityNumber` | Single generic free-text field (KTP/NPWP/company registration no.) — deliberately not split into per-scheme fields, to minimize PII surface (CLAUDE.md §5.8) |
| `externalSystem` / `externalEntityId` / `externalUrl` | Optional pointer into `notary_aml`/RAG/`notary_accounting` — reference only, never a foreign key across databases |
| `mergedIntoEntityId` | Set only when `status = MERGED`; DB CHECK enforces the two move together (Section 22) |

**Why not more entity types?** The candidate list (PERSON/COMPANY/LEGAL_ENTITY/ORGANIZATION/
FOUNDATION/ASSOCIATION/TRUST/OTHER) matches Indonesian notarial practice (PT, Yayasan,
Perkumpulan, Trust arrangements) without inventing categories no source document uses. `OTHER` is
the deliberate escape hatch instead of adding narrower types speculatively.

## Relationship

The canonical legal-relationship edge — see `docs/RELATIONSHIP_SEMANTICS.md` for the full
per-type rule table (which types allow ownership %, are transitive, require evidence, etc).

| Field | Notes |
|---|---|
| `sourceEntityId` / `targetEntityId` | FK to `entity`; `source != target` enforced by DB CHECK |
| `relationshipType` | `SHAREHOLDER_OF \| DIRECTOR_OF \| COMMISSIONER_OF \| REPRESENTS \| BENEFICIAL_OWNER_OF \| RELATED_TO` |
| `status` | `UNVERIFIED \| UNDER_REVIEW \| VERIFIED \| REJECTED \| SUPERSEDED` |
| `ownershipPercentage` | `DECIMAL(5,2)`, `0-100`, only settable for `SHAREHOLDER_OF`/`BENEFICIAL_OWNER_OF` (DB CHECK) |
| `effectiveFrom` / `effectiveTo` | Date range; `effectiveTo >= effectiveFrom` (DB CHECK); `NULL effectiveTo` = currently open-ended |
| `supersedesRelationshipId` | Self-FK, `@unique` — at most one successor per superseded row |
| `verifiedBy` / `verifiedAt` / `rejectedReason` | Who/when decided, and why if rejected — DB CHECK requires these fields be populated for `VERIFIED`/`REJECTED` status respectively |

A partial unique index (`relationship_no_concurrent_open_uq`) blocks two simultaneously
open-ended active relationships for the same (source, target, type) pair, for the types where that
must not happen — see `docs/RELATIONSHIP_SEMANTICS.md`.

## Evidence

Supports a relationship. References an external document system rather than storing files —
this application does not build a second document repository (`CLAUDE.md` §2/§4).

| Field | Notes |
|---|---|
| `relationshipId` | FK, required |
| `documentReference` / `documentType` / `documentNumber` / `documentDate` / `pageNumber` | Free-text description of the source document (e.g. "Akta Perubahan No. 12/2025", page 17) |
| `externalSystem` / `externalDocumentId` / `externalUrl` | Pointer into the RAG/document system, if available |
| `verificationStatus` | `UNVERIFIED \| VERIFIED \| REJECTED` |

If the external RAG system is unavailable, evidence rows with only free-text fields (no
`externalUrl`) remain fully usable — the Graph app does not depend on that system being online
(`CLAUDE.md` §2, Section 23).

## AuditLog

Append-only. `entity_type IN (ENTITY, RELATIONSHIP, EVIDENCE, STAFF)`, `action` constrained to the
Section 21 action list (DB CHECK). A `BEFORE UPDATE/DELETE` trigger (`prevent_update_delete()`)
rejects any attempt to modify or remove a row at the database level — verified live in
`tests/audit.test.ts`, not just assumed from application code.

## Staff

Minimal local auth — see `docs/DEPLOYMENT.md` and `CLAUDE.md` §4. `role` is a closed enum
(`VIEWER | EDITOR | VERIFIER | ADMIN`) checked by the deterministic map in
`src/lib/permissions.ts`, not a generic policy engine (Section 24; `src/lib/permissions.ts`'s
header comment explains why a rules engine would be unjustified complexity at 4 roles × 7
actions).

## Minimizing sensitive data (Section 3G)

- `Entity.identityNumber` is one free-text field, not a set of typed ID fields, and is optional.
- No fields for nationality, address, phone, email, marital status, or any other attribute not
  directly needed to identify an entity or express a relationship.
- Evidence never stores file contents — only a reference.
- Audit log stores before/after JSON snapshots of the row that changed, not arbitrary request
  payloads.
