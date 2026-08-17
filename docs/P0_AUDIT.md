# P0 Audit — Indonesian Notary Office UX Foundation

Audit performed against the repository as of commit `bdb583f` (post Next 16 upgrade), before any
P0 work began. Classification: **ALREADY EXISTS** / **PARTIALLY EXISTS** / **MISSING**.

## A. Existing screens

`src/app/(app)/`: dashboard (`page.tsx`), `entities` (list/new/[id]/[id]/edit), `relationships`
(list/new/[id]/search), `graph`, `ownership`, `evidence`, `verification`, `audit-log`,
`admin/staff`. `src/app/login/`. All English.

## B. Existing navigation

`AppShellClient.tsx` — 8 top-level items (Dashboard, Entities, Relationships, Graph Explorer,
Ownership, Evidence, Verification, Audit Trail) + conditional Staff Admin. Sidebar, not tabs.
**Reused as-is** — spec permits "route names may follow the repository's current architecture, IA
should be equivalent," and this repo's existing structure already covers every P0 concept plus
Ownership/Audit which the spec doesn't forbid keeping.

## C. Entity functionality

- `searchEntities()` (`src/lib/services/entity.ts`): search by name/legalName/identityNumber,
  filter by type/status. **ALREADY EXISTS**, but result rows don't include relationship count —
  **PARTIALLY EXISTS** per spec's "relationship count if available" requirement.
- Entity CRUD, duplicate-suggestion heuristic, merge: **ALREADY EXISTS** (out of P0 scope, left
  untouched).

## D. Relationship functionality

- Full CRUD + state machine (`UNVERIFIED → UNDER_REVIEW → VERIFIED/REJECTED`, `supersede`):
  **ALREADY EXISTS**, reused as-is (spec Step 11 explicitly says reuse, don't rebuild).
- `findRelationships()`, `getRelationship()` with source/target/evidence includes: **ALREADY
  EXISTS**.

## E. Graph functionality

- `@xyflow/react` + `dagre` layout, bounded traversal, type/status/depth/date filters, click-node
  → drawer, click-edge → drawer: **ALREADY EXISTS**. Missing: explicit "reset view" button
  (fitView is implicit on load only), active-filter summary chip row, Indonesian labels.
  **PARTIALLY EXISTS**.

## F. Evidence functionality

- `Evidence` model + service (add/verify/reject/list), `EvidenceList`/`AddEvidenceForm`
  components: **ALREADY EXISTS**. The "Hubungkan Bukti" (connect evidence) mechanism spec asks to
  reuse-if-present already exists as `AddEvidenceForm` — **ALREADY EXISTS**.

## G. Verification functionality

- Full state machine, evidence-required gating, role-gated actions (`RelationshipActions.tsx`):
  **ALREADY EXISTS**. Reused, only relabeled (Step 11 instructs reuse, not rebuild).

## H. Audit functionality

- Append-only `audit_log`, `getEntityHistory()`, `HistoryTimeline.tsx`, `/audit-log` page:
  **ALREADY EXISTS**.

## I. Reusable UI components

`Badge`, `Card`/`CardHeader`, `Button`, `Toast`, `EntityPicker`, `RelationshipTable`,
`OwnershipPanel`, `EvidenceList`, `HistoryTimeline`, `StatCard`, graph `EntityNode`/`NodeDrawer`/
`EdgeDrawer`. **ALREADY EXISTS** — all reused, none duplicated. `Badge` currently renders the raw
enum string (`status.replace(/_/g," ")`) with no icon — needs rework for the spec's icon+label
controlled vocabulary (✓/⚠/—), done centrally so every screen stays consistent.

No `Dialog`/`Select`/`Tabs` components exist as such — drawers (`NodeDrawer`/`EdgeDrawer`) and a
plain `<select>` + client-state tab switcher (`EntityDetailTabs`) fill those roles already. Not
duplicating them.

## J. Existing API endpoints

Full REST surface under `src/app/api/**` already covers every P0 read need: entity search/detail/
relationships/ownership/history, relationship detail/evidence, graph subgraph/path, dashboard
summary, audit log. **No new endpoints required for P0** — confirmed after inspection (Step 17).
One addition: `searchEntities()`'s Prisma query gains a `_count` select for relationship count
(same endpoint, no new route).

## K. Existing Prisma models

`Entity`, `Relationship`, `Evidence`, `AuditLog`, `Staff` — cover every P0 field the mockups
reference (name, legalName, entityType, status, identityNumber, relationshipType, ownershipPercentage,
effectiveFrom/To, verification fields, evidence fields, audit fields). **No schema change required
for P0.**

## L. Existing test coverage

`tests/*.test.ts` (vitest, real Postgres): temporal, validators, ownership, graph, relationship
verification, permissions, audit — 40 tests. `tests/e2e/golden-path.spec.ts` (Playwright): 5
tests, currently asserting on **English** UI strings that this P0 work will change. No dedicated
entity-search tests yet — **MISSING**, added in this pass.

## Summary table

| P0 Requirement | Status |
|---|---|
| Indonesian language | MISSING (whole UI is English) |
| Entity Search | PARTIALLY EXISTS (works, missing relationship count + Indonesian) |
| Entity Profile | PARTIALLY EXISTS (data + tabs already there, needs Ringkasan restructure + Indonesian) |
| Relationship Detail | PARTIALLY EXISTS (fully functional, needs Indonesian + clearer stored-vs-verified framing) |
| Graph filtering | PARTIALLY EXISTS (filters work, missing reset/active-indicator + Indonesian) |
| Evidence display | PARTIALLY EXISTS (functional, needs Indonesian + exact empty-state copy) |
| Verification status | PARTIALLY EXISTS (functional, needs icon+Indonesian controlled vocabulary) |

No area is fully MISSING — this is a UX/i18n pass over solid existing functionality, exactly as
the spec anticipates ("reuse before creating").
