# Architecture

## What this system does

Corporate Relationship Graph maps, searches, visualizes, verifies, and historically tracks
legal/corporate relationships between people, companies, legal entities, and organizations for a
notary office. It answers: **who is related to whom, how, when was that relationship valid, and
what evidence supports it.**

## What this system does not do

This application provides structured corporate relationship intelligence and deterministic
relationship calculations. It does not independently constitute a legal determination, AML
determination, or beneficial ownership determination unless such status is explicitly verified and
recorded by an authorized user.

It specifically does not implement (see `CLAUDE.md` §2 for the full boundary):

- AML/CDD/EDD workflow, risk scoring, sanctions screening, case management (that is `notary_aml`)
- OCR, document ingestion, embeddings, vector search, RAG chat (that is the RAG project)
- Invoicing, payments, reconciliation, general ledger (that is `notary_accounting`)

## Source of truth

The relational domain model in PostgreSQL is the source of truth — not the graph visualization.
Every screen (Dashboard, Entity detail, Graph Explorer, Ownership, Evidence, Verification, Audit
Trail) is a different *view* over the same `Entity`/`Relationship`/`Evidence`/`AuditLog` tables
via the same domain services in `src/lib/services/`. There is no separate "graph store."

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16, App Router, React 19 | Frontend + API routes in one process; started on Next 14 to match the notary office's other in-house apps (see `docs/existing_domain_inventory.md`), upgraded to 16 to close `npm audit` findings at the source (see `docs/SECURITY.md`) |
| Database | PostgreSQL, on-prem | Canonical source of truth; relational model fits the domain (entities/relationships/evidence) without needing graph-native query semantics at this scale |
| ORM | Prisma 5 | Schema-as-code, migration tooling; CHECK constraints/triggers not expressible in Prisma live as raw SQL in the migration (see `prisma/migrations/20260817000000_init/migration.sql`) |
| Graph visualization | `@xyflow/react` (React Flow) + `dagre` | Maintained, React-native, supports custom nodes/edges/interactions; `dagre` gives a hierarchical top-down layout appropriate for ownership/governance trees, unlike a force-directed layout |
| Auth | Local staff+PIN, HMAC-signed session cookie | Appropriate for a single-office LAN app with no external IdP; same pattern as `notary_accounting` |
| Deployment | Docker Compose (app + Postgres + Caddy) | One `docker compose up -d` on an office server; only Caddy is LAN-facing |

## Why Postgres, not a graph database

The master build prompt requires justifying this. At notary-office scale (hundreds to low
thousands of entities/relationships), Postgres with proper indexes and a depth/node/edge-bounded
traversal (`src/lib/services/graph.ts`) is sufficient — verified in `tests/graph.test.ts` and
`tests/ownership.test.ts` against a real database, not a mock. Nothing in this repository
demonstrates a scale or query pattern (e.g., unbounded arbitrary-depth shortest-path across
millions of edges) that a relational database with indexed FK lookups cannot serve. Revisit this
decision only if real production data volume proves otherwise.

## Layering

```
UI (src/app/**, src/components/**)
  -> API routes (src/app/api/**/route.ts)       — auth, permission check, input validation, calls services
    -> Domain services (src/lib/services/**)    — the ONE implementation of each domain concept
      -> Prisma (src/lib/prisma.ts)
        -> PostgreSQL (constraints/triggers enforce invariants the app layer also enforces)
```

Server Components (entity detail, relationship detail, dashboard, audit log, verification queue)
call domain services directly — no self-HTTP round-trip. Client Components (forms, Graph Explorer,
search) call the API routes via `src/lib/apiClient.ts`.

## Canonical, single-implementation concepts

Per `CLAUDE.md` §5 and the Section 30 anti-duplication review, each of these has exactly one
implementation, reused everywhere it's needed:

| Concept | Canonical implementation |
|---|---|
| Temporal activity predicate | `isRelationshipActiveAt()` in `src/lib/temporal.ts` |
| Ownership calculation | `src/lib/services/ownership.ts` |
| Graph traversal (bounded BFS) | `src/lib/services/graph.ts` |
| Verification state machine | `src/lib/services/relationship.ts` (markUnderReview/verify/reject/supersede) |
| Audit trail | `writeAuditLog()` in `src/lib/services/audit.ts`, backed by the append-only `audit_log` table |
| Evidence abstraction | `src/lib/services/evidence.ts` — references external systems, stores no files |
| Role permission check | `src/lib/permissions.ts` |

See `docs/existing_domain_inventory.md` for what was reused/rejected from sibling repositories
before this list was decided.
