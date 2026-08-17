# Existing Domain Inventory

## Repository state at start of build

`corporate_relationship_graph/` was an empty directory (no `.git`, no source, no `CLAUDE.md`,
no `package.json`) — fully greenfield. Every concept below is defined fresh in this repo; there
was nothing in-repo to reuse.

## Sibling repositories inspected (for stack/convention alignment only, not code reuse)

Found alongside this repo under `../`:

| Repo | Stack observed | Relevance |
|---|---|---|
| `notary_accounting` | Next.js 14 (App Router) + TS + PostgreSQL + Prisma 5 + Tailwind v4 + vitest + Docker/Caddy, local staff+PIN auth (HMAC session cookie), `AuditLog` table, `apiSuccess`/`ApiError`/`withApiHandler` response envelope | Closest architectural match. This repo's tooling, auth pattern, API envelope, and Docker/Caddy deployment shape are modeled on it (convention alignment, not code sharing — no cross-repo imports). |
| `notary_aml` | Next.js 16 + React 19 + Prisma 7 + **SQLite** (`better-sqlite3` adapter) + pm2 | Different DB (SQLite, not Postgres) and newer framework majors — not used as a template; this repo follows the master-prompt default (Next 14 + Postgres) instead. Confirmed out-of-scope domain (CDD/AML) per `CLAUDE.md` §2. |
| `notaris`, `public notary RAG` | Empty directories | Nothing to inspect. |

## Concepts checked for reuse

| Concept | Existing file/table (any repo) | Reusable across repo boundary? | Decision |
|---|---|---|---|
| Entity/Person/Company | `notary_accounting.Client` (name/type/contact only, no ownership/relationship semantics) | No — different shape, different repo, and this app must stay standalone (`CLAUDE.md` §2) | Define fresh `Entity` model here |
| Relationship/Ownership/Shareholder/Director | None found in any sibling repo | N/A | Define fresh `Relationship` model here |
| Evidence/Document | `public notary RAG` (empty — RAG/OCR system not yet built) | No — Graph must not build a second document repository | Define `Evidence` as a thin record with `externalSystem`/`externalDocumentId`/`externalUrl` pointers only, no file storage |
| Verification workflow | `notary_accounting` has `MonthEndReview` (checkpoint record, not a state machine) and `ocrExtractionJobs` status field — neither is a relationship-verification state machine | No | Define fresh `UNVERIFIED → UNDER_REVIEW → VERIFIED/REJECTED` state machine here |
| Audit | `notary_accounting.AuditLog` (entityType/entityId/action/userId/occurredAt/previousValue/newValue/reason, immutable via DB trigger) | Pattern reused (convention), not the table itself — cross-repo DB coupling is explicitly disallowed | Reimplement the same **shape** as a repo-local `AuditLog` table |
| Auth/session | `notary_accounting.Staff` + `src/lib/session.ts` (scrypt PIN hash, HMAC-signed cookie, no external IdP) | Pattern reused, not shared — each app is a separate LAN deployment with its own login | Reimplement locally; extend with a `role` enum this repo needs (`VIEWER/EDITOR/VERIFIER/ADMIN`) that the accounting app didn't need |

## Conclusion

No in-repo duplication risk (nothing pre-existed). No cross-repo domain duplication: AML,
RAG/OCR, and accounting concepts are deliberately not rebuilt here (see `CLAUDE.md` §2-3).
Tooling/auth/audit *conventions* are aligned with `notary_accounting` for consistency across the
notary office's app suite, without any code or database coupling between the two.
