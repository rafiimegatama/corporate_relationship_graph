# P0 — Indonesian Notary Office UX Foundation — Implementation Report

Scope discipline: this is a P0-only pass. No temporal "as-of" analysis engine, structure
comparison, new ownership calculation engine, new relationship-path engine, snapshots, Excel/CSV
import, bulk verification, AI assistant, AI inference, anomaly/circular-ownership detection, PDF
export, or new AML/RAG/accounting integration were added. Pre-existing P0-adjacent functionality
(ownership calculation, graph traversal, verification workflow, audit trail) was **reused and
relabeled**, not rebuilt — see `docs/P0_AUDIT.md` for the before-state classification.

## 1. P0 Implementation Summary

Every P0 requirement (Indonesian language, Entity Search, Entity Profile, Relationship Detail,
Graph filtering, Evidence display, Verification status) is implemented, tested, and deployed live.
The repository was already a functioning Corporate Relationship Graph app (see
`docs/P0_AUDIT.md`); this pass added the Indonesian-language layer, restructured three screens to
match the Step 4-6 mockups, hardened graph filtering UX, and added accessibility fixes — on top of
existing, reused domain logic.

## 2. Files Changed

52 files modified (translations, restructuring, minor logic additions), touching every page under
`src/app/(app)/**` and `src/app/login`, every shared component under `src/components/**` that
renders user-facing text, and 5 service files (`src/lib/services/{entity,relationship,evidence,
merge,staff}.ts`, `src/lib/{validators,currentUser,apiResponse,apiClient}.ts`) for Indonesian
error/toast messages.

## 3. Files Created

- `src/lib/id.ts` — the single Indonesian terminology dictionary (entity/relationship/evidence/
  audit label maps, verification-status visual vocabulary, shared UI copy). Every translated
  screen imports from here instead of hardcoding ad hoc strings, so terminology can't drift
  between screens (Step 20 requirement).
- `docs/P0_AUDIT.md` — the Step 1 audit (existing feature classification).
- `docs/P0_IMPLEMENTATION_REPORT.md` — this report.
- `tests/entity-search.test.ts` — 8 new real-database search tests.

## 4. Database Changes

**None.** No Prisma schema or migration change. `docs/P0_AUDIT.md` §K confirms the existing
`Entity`/`Relationship`/`Evidence`/`AuditLog`/`Staff` models already cover every P0 field.

## 5. API Changes

**No new endpoints.** One additive change to an existing query:
`searchEntities()` (`src/lib/services/entity.ts`) now selects a Prisma `_count` on
`relationshipsAsSource`/`relationshipsAsTarget` and returns a `relationshipCount` field per
result — satisfies the Entity Search spec's "relationship count if available" without a second
query per row. No breaking change to the existing `GET /api/entities` response shape (additive
field only).

## 6. UI Changes

- **Entity Search** (`/entities`): now the explicit "Cari Entitas" screen with a visible search
  button (not just Enter-to-search), a relationship-count column, and the exact
  "Entitas tidak ditemukan" empty state with a hint.
- **Entity Profile** (`/entities/[id]`): restructured into Ringkasan / Informasi Entitas /
  Hubungan / Kepemilikan / Bukti Pendukung / Riwayat Aktivitas tabs, with a RINGKASAN summary row
  (Hubungan / Terverifikasi / Perlu Diverifikasi counts) matching the Step 5 mockup.
- **Relationship Detail** (`/relationships/[id]`): now shows the source → relationship type →
  target as a vertical arrow diagram (not just an inline `→`), with a dedicated "Status
  Verifikasi" card carrying the internal-verification scope note (Step 10).
- **Graph Explorer** (`/graph`): Indonesian filter chips, an active-filter summary row ("Filter
  aktif: ... · Hapus semua"), a "Reset Filter" button, an explicit "Atur Ulang Tampilan"
  (fit-view) button, and distinct empty states for "no focus selected" vs. "focus selected but no
  relationships."
- **Evidence, Verification, Audit Trail, Ownership, Dashboard, Login, Staff Admin**: fully
  translated, reusing the same shared components (`EvidenceList`, `RelationshipTable`,
  `RelationshipActions`, `OwnershipPanel`, `HistoryTimeline`, `Badge`) — no duplicate rendering
  paths were created.

## 7. Indonesian Terminology Changes

Centralized in `src/lib/id.ts`: entity type/status labels, relationship type labels (short + long
form, e.g. `BENEFICIAL_OWNER_OF` → "Pengendali (Pemilik Manfaat)" per the spec's Controller →
Pengendali mapping), relationship/evidence verification-status labels with an icon+tone (✓/⚠/✕/—,
never color alone), audit action/entity-type labels, staff role labels, and shared UI copy
(search/loading/error/graph/evidence/verification strings). Internal identifiers — Prisma model
names, TypeScript enum values, API field names, route paths — are unchanged, exactly as Step 3
requires.

## 8. Search Behavior

`searchEntities()` matches `displayName`, `legalName`, and `identityNumber`, case-insensitively,
partial or exact. Verified live in `tests/entity-search.test.ts` (8 tests, real Postgres): exact
match, partial match, case-insensitive (both cases), identifier match, no-result, empty-search
(returns all), entityType filter, and the new `relationshipCount` field. No LLM involved (Step 4
requirement) — this was already true and remains true.

## 9. Entity Profile Behavior

Ringkasan counts are computed from **current** (non-`REJECTED`/`SUPERSEDED`) relationships only —
`REJECTED`/`SUPERSEDED` are permanently historical and excluded from "how many relationships does
this entity have right now," matching the temporal/status semantics already established elsewhere
in the app (`isStatusCurrent()`). No field is fabricated: `legalName`/`identityNumber` show
"Belum tersedia" when null rather than inventing a value.

## 10. Relationship Detail Behavior

The source→type→target diagram and the "Status Verifikasi" card make the direction and
verification state unambiguous without reading a graph edge. Calculated ownership (surfaced
elsewhere, on the Ownership tab/page) is never relabeled as a stored relationship fact here — the
distinction from Step 6 rule 3 is maintained via `docs/OWNERSHIP_CALCULATION.md`'s existing
"calculated, not confirmed" labeling, now also in Indonesian
("bukan penetapan pemilik manfaat yang terkonfirmasi... kecuali telah diverifikasi").

## 11. Graph Filtering Behavior

Relationship-type and verification-status filters are deterministic pill toggles
(`aria-pressed`), reversible via a per-filter-group "Reset Filter" button and a global "Hapus
semua" in the active-filter summary row. Verified live in
`tests/e2e/golden-path.spec.ts` ("graph relationship-type filter toggles and shows an
active-filter indicator").

## 12. Evidence Behavior

Unchanged data model/mechanism (`AddEvidenceForm`/`EvidenceList`, references an external
document system, stores no files — Step 9). Empty states use the exact spec copy
("Belum ada bukti pendukung.") via the shared `UI_TEXT_ID.evidence` dictionary so the message
never drifts between the entity Bukti Pendukung tab, the relationship detail page, and the global
`/evidence` queue.

## 13. Verification Behavior

Reused entirely (`RelationshipActions`, the existing `UNVERIFIED → UNDER_REVIEW → VERIFIED/
REJECTED`/`supersede` state machine, evidence-required gating, `writeAuditLog()`). Only the labels
changed. The internal-vs-government verification scope is now explicit on the relationship detail
page: "Terverifikasi secara internal oleh staf kantor, bukan oleh instansi pemerintah." (Step 10).
No second audit mechanism was created.

## 14. Tests Executed

```
npm run typecheck   → clean
npm run lint         → clean (0 errors, 0 warnings)
npm test             → 8 files, 48/48 passed (real Postgres, not mocked)
npm run test:e2e      → 6/6 passed (real Chromium, real running app)
npm run build         → clean production build, 41 routes compiled
npm audit             → 0 vulnerabilities
```

New tests this pass: `tests/entity-search.test.ts` (8 tests — exact/partial/case-insensitive/
identifier match, no-result, empty-search, type filter, relationshipCount field). Updated:
`tests/e2e/golden-path.spec.ts` (all UI-text assertions moved to Indonesian; added a 6th test for
the graph filter active-indicator). All pre-existing 40 unit tests still pass unmodified — no
regression.

## 15. Test Results

**PASS** across the board — see the exact commands and counts in §14. One transient E2E failure
was found and fixed during this pass (not a pre-existing bug): the relationship-status assertion
used `{ exact: true }` text matching against a `Badge`, whose icon glyph (✓) is a sibling DOM text
node — exact match against "Terverifikasi" alone never matched "✓Terverifikasi". Fixed by matching
non-exact (consistent with the equivalent evidence-badge assertion earlier in the same test).

## 16. Build Result

**PASS.** `npm run build` completed cleanly (41 routes, no compile errors). `docker build`
completed and the rebuilt image was deployed to the live LAN stack (`docker compose up -d --build
app`) — confirmed healthy and serving the Indonesian UI over HTTPS through Caddy
(`curl -sk https://localhost/login` returns "Peta Hubungan Korporasi" / "Masuk untuk staf kantor
notaris").

## 17. Known Limitations

- **Graph node accessible labels omit relationship count.** Step 15's example
  ("PT ABC Indonesia, badan hukum, 12 hubungan") includes a count; `EntityNode`'s `aria-label`
  only carries name + type, because adding a count would mean an extra query per rendered node in
  a bounded-but-still-multi-node subgraph. Acceptable trade-off given the bounded-traversal
  performance principle already established in this app; the count is one click away in the
  node's drawer.
- **React Flow's built-in Controls (zoom/fit/lock) carry the library's own English `aria-label`s**
  (e.g. "zoom in"). Not overridden — forking or wrapping the library's internals for this alone
  was judged out of proportion to the benefit for an otherwise fully-Indonesian screen.
- **Entity-level verification status is not shown in search results.** Verification is a
  `Relationship`/`Evidence` property in this schema, not an `Entity` property (confirmed in
  `docs/P0_AUDIT.md`) — there is no single "is this entity verified" boolean to show, so the
  spec's "verification status if available" is honestly *not available* for entities themselves,
  only per-relationship.
- **`docs/P0_AUDIT.md` and this report are themselves in English** — internal engineering
  documentation, not staff-facing UI, so out of scope for the Indonesian-language requirement
  (Step 3 only covers user-facing strings).

## 18. P1+ Features Intentionally NOT Implemented

Per the explicit scope-discipline instruction, added to Future Opportunities instead of built:

| Feature | Why useful | Suggested priority | Dependencies |
|---|---|---|---|
| Temporal "as-of" date analysis UI polish | Deeper historical reconstruction UX beyond the existing as-of-date graph filter | P1 | None — data model already supports it |
| Structure comparison (e.g., ownership at two dates side by side) | Common notary due-diligence task | P1 | As-of analysis |
| Bulk verification | Faster throughput for verifiers with large queues | P1/P2 | Verification queue UX validated with real staff first |
| Excel/CSV import | Faster onboarding of existing corporate records | P2 | Data-quality/validation strategy for imported rows |
| PDF export of entity/relationship profile | Notary deliverable format | P2 | Print-friendly layout work |
| Graph node relationship-count in accessible label | Full parity with Step 15's example | P2 | Cheap aggregate query or denormalized count column |
| Localized React Flow controls | Full end-to-end Indonesian, including library chrome | P3 | Custom Controls component or upstream i18n support |

## 19. Recommended Next Step

Human UAT with actual notary-office staff reading the Indonesian terminology (some translation
choices — e.g. "Pengendali (Pemilik Manfaat)" for `BENEFICIAL_OWNER_OF`, "Catat Perubahan" for
supersede — are reasonable renderings but were not validated with a native domain expert). Capture
any terminology corrections back into `src/lib/id.ts` as the single source of truth so they
propagate everywhere automatically.
