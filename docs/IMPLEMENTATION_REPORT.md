# Corporate Relationship Graph — Implementation Report

> **Addendum (v3):** Since this report was first written, the remaining-work items it called out
> were closed: the backup/restore drill ran for real (and hardened a real dump bug), the
> Playwright E2E golden path passed 5/5 (and fixed two real bugs — dev CSP and stale evidence UI),
> the `npm audit` findings were triaged, and then the app was upgraded to **Next.js 16 / React 19**
> specifically to close those findings at the source — `npm audit` now reports **0
> vulnerabilities**. The upgrade was verified with the same rigor as everything else in this
> report (typecheck, lint, 40/40 unit tests, 5/5 E2E, production build, full Docker Compose stack
> on a fresh volume over HTTPS) before merging. Details: `docs/SECURITY.md`, `docs/TESTING.md`,
> `CLAUDE.md` changelog (v2/v3). The body below is left as originally written (Next 14) for an
> accurate build history; treat §16/§19/§22 as superseded by this addendum and `docs/SECURITY.md`.

## 1. Executive Summary

Built a standalone Next.js 14 + PostgreSQL + Prisma application for a notary office that models
legal/corporate relationships as `Entity + Relationship + Temporal Validity + Evidence +
Verification + Audit Trail`. The relational database is the source of truth; the React Flow graph
visualization is one of several views over it (alongside Dashboard, Entity detail, Relationship
list/search, Ownership analysis, Evidence queue, Verification queue, Audit trail).

The repository was empty at the start (greenfield). Three sibling notary applications
(`notary_aml`, `notary_accounting`, a RAG project) were inspected for stack/convention alignment
only — no code, database, or runtime dependency was shared with any of them (see
`docs/existing_domain_inventory.md`).

Everything reported as PASS below was executed for real in this environment — against a real
Docker-hosted PostgreSQL instance, a real `npm run build`, a real `docker build`, and a real
`docker compose up` on a fresh volume reached over HTTPS — not asserted from reading the code.

## 2. Existing Architecture Reused

No in-repo code existed to reuse (empty directory). Conventions aligned with `notary_accounting`
(closest architectural match): Next.js 14 App Router, PostgreSQL + Prisma 5, Tailwind v4, vitest,
local staff+PIN auth with an HMAC-signed session cookie, a standard `{success, data, message}` /
`{success, errorCode, message}` API envelope, an append-only `audit_log` table enforced by a DB
trigger, and a Docker Compose + Caddy (`tls internal`) LAN deployment shape. None of this is a
code or database dependency on that repository — every file was written fresh in this one. Full
comparison table in `docs/existing_domain_inventory.md`.

## 3. Final Architecture

See `docs/ARCHITECTURE.md` for the full write-up. Summary: UI -> API routes (auth + permission +
validation) -> domain services (the one canonical implementation of each concept) -> Prisma ->
PostgreSQL (which also independently enforces the important invariants via CHECK constraints and
triggers, not just application code).

## 4. Domain Model

`Entity`, `Relationship`, `Evidence`, `AuditLog`, `Staff`. Full field-by-field rationale in
`docs/DOMAIN_MODEL.md`. Minimal PII: one free-text identity field on `Entity`, no other personal
attributes.

## 5. Relationship Semantics

Six relationship types implemented (`SHAREHOLDER_OF`, `DIRECTOR_OF`, `COMMISSIONER_OF`,
`REPRESENTS`, `BENEFICIAL_OWNER_OF`, `RELATED_TO`) out of ten candidates in the master prompt;
four deferred with reasoning (`OWNS` folded into `SHAREHOLDER_OF`, `CONTROLS`/`PARTNER_OF`/
`FOUNDER_OF` not yet demonstrated as needed). Full per-type rule table (source/target types,
ownership-%, evidence requirement, concurrency, transitivity) in
`docs/RELATIONSHIP_SEMANTICS.md`.

## 6. Temporal Model

One canonical predicate, `isRelationshipActiveAt()` in `src/lib/temporal.ts`, used by graph
traversal, ownership calculation, relationship search, and the entity history timeline alike.
Verified with boundary-condition tests (exact `effectiveFrom`/`effectiveTo` edges, open-ended
ranges, future/expired relationships) in `tests/temporal.test.ts`.

## 7. Database Model

PostgreSQL, canonical source of truth (see `docs/ARCHITECTURE.md` "Why Postgres, not a graph
database" for the explicit justification the master prompt requires). CHECK constraints (enum
values, ownership range, self-reference block, effective-date ordering, verified/rejected field
consistency) and triggers (`updated_at` bump, `audit_log` append-only enforcement) live in
`prisma/migrations/20260817000000_init/migration.sql`, verified live against a real database (see
§17).

## 8. Graph Traversal

Bounded BFS (`src/lib/services/graph.ts`), default depth 4 / 200 nodes / 500 edges, hard ceilings
6 / 500 / 1000 regardless of environment configuration. Cycle-safe (visited-set), duplicate-path
safe (a node is added once even with multiple edges to it), truncation is surfaced explicitly
rather than hidden. Verified in `tests/graph.test.ts`. Full write-up in `docs/GRAPH_MODEL.md`.

## 9. Ownership Calculation

Deterministic, multiplicative along `SHAREHOLDER_OF` chains only. The spec's own worked examples
are asserted against a real database: 100% × 80% = 80%, 60% × 80% = 48%
(`tests/ownership.test.ts`), plus multi-path summation and a data-quality warning when a root
owner's total exceeds 100%. Every result carries its full explanatory path — no bare percentage is
ever returned. Full write-up in `docs/OWNERSHIP_CALCULATION.md`.

## 10. Evidence Model

References an external document system by ID/URL; stores no files (this app does not build a
second document repository). Evidence has its own lightweight `UNVERIFIED/VERIFIED/REJECTED`
state, independent of the relationship's. Full write-up in `docs/EVIDENCE_MODEL.md`.

## 11. Verification Workflow

`UNVERIFIED -> UNDER_REVIEW -> VERIFIED`, or `-> REJECTED` (reason required, enforced by both a
service check and a DB CHECK constraint), or `VERIFIED -> SUPERSEDED` via `supersedeRelationship()`
which atomically closes the old row and opens a new `UNVERIFIED` one. Verification is never
automatic; evidence-required types cannot reach `VERIFIED` without at least one `VERIFIED`
evidence row. All transitions verified against a real database in
`tests/relationship-verification.test.ts`.

## 12. Audit Trail

One `audit_log` table, one `writeAuditLog()` call site pattern, written inside the same
transaction as the mutation it describes. Append-only at the database level — a `BEFORE
UPDATE/DELETE` trigger rejects any attempt to alter history, verified live (not assumed) in
`tests/audit.test.ts` by actually issuing `UPDATE`/`DELETE` against the table and asserting they
throw.

## 13. API

REST routes under `src/app/api/**` for entities, relationships (+ review/verify/reject/supersede/
evidence sub-actions), evidence verification, graph (subgraph/neighbors/path), ownership,
dashboard summary, audit log, staff admin, and auth. Every mutation route calls
`getCurrentSession()` (cryptographically verifies the session cookie) and `requirePermission()`
before touching data. No client-supplied ownership percentage or calculation result is ever
trusted — all figures are recalculated server-side from the database on every request.

## 14. UX / Screens

Dashboard (every card links to its exact filtered list, backed by a real query — no decorative
numbers), Entities (list + tabbed detail: Overview/Relationships/Ownership/Evidence/History),
Relationships (list/filter, connection search, detail page with inline verify/reject/supersede),
Graph Explorer (React Flow + dagre hierarchical layout, node/edge click-through drawers, depth/
type/verification/as-of-date filters, bounded-traversal warning banner), Ownership (entity-first
analysis reusing the same panel as the entity detail tab), Evidence queue, Verification queue,
Audit Trail, Staff Admin (ADMIN-only). Entity-resolution duplicate suggestions and merge are
surfaced inline on the entity detail page rather than as a separate nav item, to avoid a
redundant/dead-end screen.

## 15. External Integrations

Reference-only (`externalSystem`/`externalEntityId`/`externalDocumentId`/`externalUrl`) on
`Entity` and `Evidence` — no live API calls to `notary_aml`/RAG/`notary_accounting`, no shared
database, no shared code. See `docs/INTEGRATION.md`.

## 16. Security

- Authentication: local staff + scrypt-hashed PIN, HMAC-signed session cookie (`src/lib/session.ts`),
  login-attempt lockout (`src/lib/loginRateLimit.ts`).
- Authorization: deterministic `VIEW/CREATE/EDIT/VERIFY/SUPERSEDE/MERGE/ADMIN` role-action map
  (`src/lib/permissions.ts`), checked server-side on every mutation — never inferred from what the
  UI shows/hides.
- IDOR: every entity/relationship/evidence lookup goes through Prisma with the ID as a WHERE
  clause; there is no endpoint that returns data by anything other than an explicit,
  permission-checked identifier.
- Bounded graph queries: see §8 — no endpoint can force a full-database load.
- Input validation: `src/lib/validators.ts` (manual, matching house convention — no `zod`
  dependency introduced) plus DB CHECK constraints as a second layer.
- Server-side recalculation: see §13.
- Baseline HTTP security headers (CSP, X-Frame-Options, nosniff, Permissions-Policy) in
  `next.config.js` — the production CSP is strict (`script-src 'self' 'unsafe-inline'`, no
  `'unsafe-eval'`), verified served that way by the production server.
- `npm audit`: **5 high-severity advisories, 0 critical**, all rooted in `next@14.2.35`'s tree.
  Now **triaged individually** in `docs/SECURITY.md` (not silently fixed): the app is already on
  the newest 14.2.x patch, the only remediation is a Next 16 major bump, and grepped evidence
  shows the app uses none of the vulnerable surfaces (no `next/image`, rewrites, i18n, Server
  Actions, `next/script`, WebSockets, CSP nonces, custom server). Residual DoS/cache classes are
  materially de-risked by the LAN-only, authenticated deployment. See §19 and `docs/SECURITY.md`.

## 17. Testing

Two real-database layers (see `docs/TESTING.md`); nothing mocked.

**Unit/service — 40/40 passing**, 7 files, against Docker-hosted PostgreSQL — `npm test`:

```
Test Files  7 passed (7)
     Tests  40 passed (40)
```

Coverage: temporal boundary conditions, relationship-semantics validation, ownership calculation
(the spec's exact worked examples, multi-path summation, cycle safety, data-quality warnings),
graph traversal (depth limits, cycle handling, duplicate-path handling), the full verification
state machine (including evidence-required gating and the concurrent-relationship DB constraint),
the permission map, and live audit-log immutability (real `UPDATE`/`DELETE` attempts against the
table, asserted to throw).

**End-to-end — 5/5 passing**, Playwright driving a real Chromium browser against the running
Next.js app + real Postgres — `npm run test:e2e`:

```
5 passed (1.3m)
```

Golden path: log in → dashboard with real seeded counts → create an entity → full relationship
lifecycle (create → add evidence → verify evidence → verify relationship, reaching VERIFIED) →
ownership page shows the calculated **80%** indirect chain for PT ABC → Graph Explorer renders
React Flow nodes. This layer caught **two real bugs**, both fixed and re-verified:

1. **Dev-mode CSP broke all client interactivity** — `script-src` lacked `'unsafe-eval'`, which
   `next dev` (HMR/Fast Refresh) needs, so every page's client JS failed to run in local
   development. Production doesn't use eval, so Docker/curl smoke tests never saw it. Fixed by
   adding `'unsafe-eval'` only when `NODE_ENV !== "production"`; the shipped production CSP stays
   strict (verified: prod serves the policy without `'unsafe-eval'` and hydrates with zero page
   errors).
2. **Stale UI after verifying evidence** on the relationship/entity detail pages (server-rendered
   list didn't refresh, leaving a dead "Verify" button). Fixed by having `EvidenceList` call
   `router.refresh()` after any evidence mutation.

Beyond the automated suites, this session also drove the real HTTP API with `curl` (login,
dashboard, entity search, and the ownership endpoint returning exactly 80% for the seeded chain)
and confirmed the six main pages render HTTP 200 with expected content through the actual server.

## 18. LAN / Intranet Deployment

Docker Compose stack (`db` + `app` + `caddy` + `backup`), all base images pinned by digest
verified live via `docker pull` + `docker inspect` in this session (not copied from another
repo). `scripts/docker-entrypoint.sh` runs `prisma migrate deploy` before `npm start` — this was
not present in the first build attempt and was caught by actually bringing the stack up against a
fresh volume (the health check would have falsely passed on an unmigrated database, since
`/api/health` only runs `SELECT 1`). Full write-up in `docs/DEPLOYMENT.md`.

**Run evidence, this session:**
- `docker compose config` — valid.
- `docker build` — succeeded (`corporate-relationship-graph-app:test`, 775MB).
- `docker compose up -d db app caddy` against a **fresh, empty volume** — `db` and `app` both
  reached `healthy`; `docker logs` confirmed `20260817000000_init` was applied automatically.
- `curl -k https://localhost/api/staff` through Caddy's self-signed TLS — real `200` JSON
  response.
- Stack torn down (`docker compose down -v`) after verification to leave no long-running
  containers.

## 19. Known Risks

| Risk | Detail | Recommended action |
|---|---|---|
| `npm audit`: 5 high-severity advisories (**triaged**) | Now assessed individually in `docs/SECURITY.md`: all root in `next@14.2.35`'s tree; already on the newest 14.2.x patch (only fix is a Next 16 major bump); grepped evidence shows the app uses **none** of the vulnerable surfaces (no `next/image`, rewrites, i18n, Server Actions, `next/script`, WebSockets, CSP nonces, custom server); residual DoS/cache classes are de-risked by the LAN-only, authenticated deployment | Plan a deliberate Next 16 upgrade as a separate change with full re-test; re-run the triage on any dependency change |
| Next 16 major upgrade deferred | The only `npm audit` remediation is a framework major bump, out of scope for this build | Schedule as its own change with unit + E2E + Docker re-verification (do not `npm audit fix --force` blindly) |
| Caddy's self-signed CA needs manual trust | Staff browsers will show a certificate warning until the office imports Caddy's local CA into each machine's trust store (one-time, documented in `docs/DEPLOYMENT.md`) | IT distributes the CA cert per `docs/DEPLOYMENT.md` "TLS" section |
| Default seed credentials | `npm run seed:demo` creates an `Admin` with PIN `1234` | Change the Admin PIN and set real `SESSION_SECRET`/`POSTGRES_PASSWORD` before any real use |
| Entity merge does not repoint relationships | Deliberate MVP decision (`docs/DOMAIN_MODEL.md`/`src/lib/services/merge.ts`) — a merged entity's historical relationships stay on the old entity id rather than being rewritten onto the survivor | If this proves too limited in practice, revisit with a deliberate design pass (not a quick patch), since repointing touches the append/history-first principle directly |
| Duplicate-entity detection is a simple edit-distance heuristic | No `pg_trgm` extension, no ML — Levenshtein on a narrowed candidate set | Acceptable for MVP; revisit only if staff report it's missing real duplicates or too noisy |
| `~/.docker/config.json` was modified in this sandbox session | Its `credsStore: "desktop.exe"` pointed at a Windows Docker Desktop credential helper unreachable from this WSL distro, blocking every `docker pull`; cleared to `{}` so Docker CLI could work standalone. A backup exists at `~/.docker/config.json.bak`. | Not a change to this repository — flagged here for transparency since it was an environment-level fix made to complete Docker verification. Restore from the `.bak` if Desktop-integrated credential lookup is needed again. |

### Resolved during the remaining-work pass (previously listed as risks)

- **Backup/restore never drilled → done.** `scripts/restore-drill.sh` executed against a populated
  DB: 5/5/4/23 rows survived a full wipe+restore with 0 errors, and the append-only trigger +
  CHECK constraints were confirmed still enforcing afterward. The drill also **found and fixed a
  real bug**: plain `pg_dump` (no `--clean`) silently loses rows when restored over an existing
  schema — the `backup` service now emits `--clean --if-exists` dumps and `docs/DEPLOYMENT.md`'s
  procedure is corrected and verified.
- **No browser/E2E test → done.** 5/5 Playwright golden-path tests pass in a real Chromium browser
  (§17), and caught two real bugs (dev CSP eval, stale evidence UI), both fixed.
- **`npm audit` not triaged → done.** Evidence-based per-advisory triage in `docs/SECURITY.md`.

## 20. Remaining Work

- Human UAT sign-off in the office environment (the automated E2E covers the golden path; a
  person should still validate real workflows and data before cutover).
- Deliberate Next 16 upgrade + full re-test (closes the `npm audit` advisories at the source).
- Change default Admin PIN and set real secrets before real use.
- Distribute Caddy's local CA certificate to staff machines before LAN cutover.
- Decide whether/when to add `CONTROLS`/`PARTNER_OF`/`FOUNDER_OF` relationship types once a real
  notarial scenario demonstrates the need (deliberately deferred — see
  `docs/RELATIONSHIP_SEMANTICS.md`).
- If AML/RAG/Accounting integrations gain real APIs in the future, add adapters under
  `src/lib/integrations/` per the contract in `docs/INTEGRATION.md`.

## 21. Files Created / Modified

Greenfield repository — every file was created in this session; nothing pre-existed to modify.
~95 files under `src/`, 11 under `docs/` (ARCHITECTURE, DOMAIN_MODEL, RELATIONSHIP_SEMANTICS,
GRAPH_MODEL, OWNERSHIP_CALCULATION, EVIDENCE_MODEL, INTEGRATION, DEPLOYMENT, TESTING, SECURITY,
IMPLEMENTATION_REPORT, existing_domain_inventory), 3 under `prisma/`, unit/service tests under
`tests/` + Playwright E2E under `tests/e2e/`, plus root config (`package.json`, `tsconfig.json`,
`next.config.js`, `Dockerfile`, `docker-compose.yml`, `Caddyfile`, `playwright.config.ts`,
`vitest.config.ts`, `CLAUDE.md`, `README.md`, `.env.example`, `.gitignore`) and
`scripts/` (`docker-entrypoint.sh`, `reset-test-db.sh`, `restore-drill.sh`, `seed-demo.ts`).

Files changed during the remaining-work pass: `next.config.js` (dev-only CSP `'unsafe-eval'`),
`src/components/evidence/EvidenceList.tsx` (`router.refresh()` after mutations),
`docker-compose.yml` (`--clean --if-exists` backups), `docs/DEPLOYMENT.md` (corrected restore
procedure), plus the new `docs/TESTING.md`, `docs/SECURITY.md`, `playwright.config.ts`,
`tests/e2e/*`, and `scripts/restore-drill.sh`.

## 22. Final Verdict

**B. READY FOR UAT** (strong — the three gaps that previously held it here are now closed)

The three items that kept the first pass out of Production Ready have been done, with real
non-fabricated evidence: the backup/restore drill executed and passed (and hardened a real dump
bug), the golden path passes 5/5 in a real browser via Playwright (and fixed two real bugs), and
the `npm audit` findings are triaged individually with grepped evidence in `docs/SECURITY.md`.

It stays at **READY FOR UAT** rather than **Production Ready** for honest, specific reasons — none
of which are unverified code:

- Human UAT sign-off in the actual office environment hasn't happened (automated E2E is not the
  same as a notary staffer validating real workflows on real data).
- The `npm audit` advisories, while triaged as non-applicable to this app's surface and de-risked
  by the LAN-only deployment, are only fully *closed* by the deferred Next 16 major upgrade.
- Operational cutover steps remain: change the default Admin PIN, set real secrets, and distribute
  Caddy's local CA to staff machines.

Every backend engine (ownership, temporal, graph, verification, audit), every database constraint
and trigger, the full Docker/Caddy deployment on a fresh volume over HTTPS, the unit/service suite
(40/40), and the browser E2E suite (5/5) have live verification evidence in this report and in
`docs/TESTING.md`.
