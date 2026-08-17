# CLAUDE.md — Corporate Relationship Graph

Read this file before making any change to this project. For deeper detail see
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DOMAIN_MODEL.md`](docs/DOMAIN_MODEL.md),
[`docs/RELATIONSHIP_SEMANTICS.md`](docs/RELATIONSHIP_SEMANTICS.md).

## 1. Product Context

STANDALONE web portal for a notary office mapping, searching, visualizing, verifying, and
historically tracking legal/corporate relationships between people, companies, legal entities,
and organizations.

Core question the product answers: **WHO is related to WHOM, HOW, WHEN was it valid, and WHAT
EVIDENCE supports it.**

The graph visualization is NOT the source of truth. The relational domain model is:

```
Entity + Relationship + Temporal Validity + Evidence + Verification + Audit Trail
```

## 2. Product Boundary — Non-Negotiable

This repo is intentionally separate from three sibling notary systems and MUST NOT recreate
their domains:

| System | Lives at | This repo must NOT build |
|---|---|---|
| `notary_aml` (aml_notarist) | `../notary_aml` | CDD/EDD workflow, AML risk scoring, sanctions screening, suspicious transaction detection, compliance case management |
| `public notary RAG` (notarist-rag-project) | `../public notary RAG` | OCR pipeline, document ingestion, embeddings, vector DB, RAG chatbot, document retrieval engine |
| `notary_accounting` (accounting-notary) | `../notary_accounting` | invoices, payments, payment allocation, bank reconciliation, month-end control, general ledger |

This app may reference those systems via `externalSystem` / `externalEntityId` /
`externalDocumentId` / `externalUrl` fields but must never duplicate their business logic or
couple directly to their databases.

## 3. Non-Goals (this repo specifically)

No LLM for ownership calculation, graph traversal, legal relationship determination, temporal
filtering, or verification state — all of that is deterministic code. No autonomous legal/AML/UBO
determination — the app calculates and displays; a human verifies. No AI entity resolution/merge
in MVP — human-controlled only. No unbounded graph traversal.

## 4. Tech Stack

- **Framework**: Next.js 16 (App Router, React 19) — frontend + API routes in one process.
  `params`/`searchParams` are Promises (Next 15+); `requireSession()` is async. ESLint runs via
  flat config (`eslint.config.mjs`, ESLint 9 — `next lint` was removed in Next 16, use `npm run
  lint` -> `eslint .`).
- **Database**: PostgreSQL, on-prem, hosted on the same office server. **Canonical source of
  truth** — no separate graph database. Revisit only if repository evidence/scale ever
  demonstrates Postgres recursive CTEs are insufficient for traversal depth actually used.
- **ORM**: Prisma 5.
- **Graph visualization**: `@xyflow/react` (React Flow) + `dagre` for hierarchical auto-layout —
  chosen over a force-directed layout because ownership/governance chains read as a tree, not a
  cloud, for notary staff.
- **UI**: Tailwind CSS v4 (`src/app/globals.css`, tokens in `@theme`) + `lucide-react` icons.
- **Auth**: minimal local — `Staff` table (name + scrypt-hashed PIN), signed HMAC session cookie
  (`src/lib/session.ts`), no external IdP. `Staff.role` is a small closed enum
  (`VIEWER | EDITOR | VERIFIER | ADMIN`) checked by a deterministic permission map
  (`src/lib/permissions.ts`) — not a generic policy engine.
- **Deployment**: single Docker Compose stack (app + Postgres + Caddy TLS front door) on one
  office PC/mini-server, staff reach it over LAN. See `docs/DEPLOYMENT.md`.

## 5. Key Design Constraints

1. A relationship is never destructively overwritten to change a percentage or date — supersede
   (new row referencing the old via `supersedesRelationshipId`), never mutate history away.
2. Every relationship edge carries: type, source, target, temporal validity, verification status,
   evidence references, audit trail. A bare `source -> target` row is not a valid relationship.
3. `isRelationshipActiveAt(relationship, date)` in `src/lib/temporal.ts` is the **one** canonical
   temporal predicate — used by graph, timeline, ownership, and search alike. Do not reimplement
   date-range logic elsewhere.
4. Ownership calculation (`src/lib/services/ownership.ts`) is the **one** canonical
   implementation. Every result returns the full path + evidence + verification metadata, never a
   bare number. Label results "Calculated indirect ownership", never "Confirmed beneficial owner",
   unless a human explicitly verified that exact relationship.
5. Graph traversal is always bounded (`src/lib/graphLimits.ts`: max depth/nodes/edges). No
   endpoint may load the full graph.
6. Every material mutation writes one `AuditLog` row in the same transaction as the mutation
   (`src/lib/services/audit.ts`). Reuse this — do not build a second audit mechanism.
7. Entity/relationship merges and rejections are additive+flagged, never a destructive delete.
8. Minimize PII — only fields the product actually needs (see `docs/DOMAIN_MODEL.md`).

## 6. Running Locally

```
docker compose up -d db        # Postgres only, for local dev against the host Next.js process
npm install
npm run prisma:migrate
npm run dev
```

Or the full stack (matches office deployment): `docker compose up -d`.

## 7. Riwayat Perubahan

| Version | Change |
|---|---|
| v1 | Initial one-shot build: domain model, services, API, Graph Explorer, Docker/LAN deployment. |
| v2 | Backup/restore drill (real, passed — fixed a `pg_dump` restore bug along the way), Playwright E2E golden-path suite (found + fixed a dev-CSP bug and a stale-evidence-UI bug), `npm audit` triage (`docs/SECURITY.md`). |
| v3 | Upgraded Next.js 14→16 and React 18→19 to close the `npm audit` findings at the source (0 vulnerabilities after). Async `params`/`searchParams`/`cookies()` throughout; ESLint migrated to flat config (ESLint 9, `next lint` removed). Re-verified: typecheck, lint, 40/40 unit tests, 5/5 E2E, production build all clean. |
| v4 | P0 Indonesian-language pass (`docs/P0_IMPLEMENTATION_REPORT.md`): Bahasa Indonesia UI throughout via a single label dictionary (`src/lib/id.ts`); Entity Search gained a relationship count; Entity Profile restructured into Ringkasan/Informasi/Hubungan/Kepemilikan/Bukti/Riwayat tabs; Relationship Detail got a source→type→target arrow diagram; Graph Explorer got active-filter indicator, reset-filter, and reset-view controls plus Escape-to-close drawers. 48/48 unit tests (8 new search tests), 6/6 E2E, 0 npm audit vulnerabilities. No schema or new-endpoint changes. |

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
