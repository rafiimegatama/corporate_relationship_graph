# Testing

Two layers, both run against a **real PostgreSQL** (never mocked), because so much of this
domain's correctness lives in DB constraints/triggers, not just application code.

## Unit / service tests (vitest)

```bash
npm test        # pretest resets + reseeds the dev DB, then runs vitest
```

40 tests across 7 files: temporal boundaries, relationship-semantics validation, ownership
calculation (the spec's exact 100%×80%=80% / 60%×80%=48% worked examples, multi-path summation,
cycle safety, >100% data-quality warning), bounded graph traversal (depth/cycle/duplicate-path),
the full verification state machine (including evidence-required gating and the concurrent-open DB
constraint), the permission map, and live audit-log immutability (real `UPDATE`/`DELETE` asserted
to throw).

`pretest` (`scripts/reset-test-db.sh`) applies migrations and truncates all tables — so a
`npm test` run leaves the dev database empty. Reseed with `npm run seed:demo` afterward if you
want demo data back for manual dev.

## End-to-end tests (Playwright)

```bash
npm run test:e2e     # boots `next dev` on :3100, seeds, drives a real Chromium browser
```

`playwright.config.ts` scopes `testDir` to `tests/e2e` so Playwright's default `*.test.ts` match
does not collide with the vitest suites under `tests/`. `tests/e2e/global-setup.ts` truncates and
reseeds the dev DB (via the real `scripts/seed-demo.ts`) before the run.

`tests/e2e/golden-path.spec.ts` drives the actual product paths a notary staffer would use:

1. Log in (staff + PIN) and land on the Dashboard with real seeded counts.
2. Create an entity through the form.
3. Full relationship lifecycle: create a `SHAREHOLDER_OF` relationship, attach evidence, verify
   the evidence, then verify the relationship — asserting the `VERIFIED` state is reached.
4. Ownership page shows the calculated **80%** indirect chain for PT ABC (Jane → PT XYZ → PT ABC).
5. Graph Explorer renders React Flow nodes for a focused entity.

All 5 pass against the real running app.

### Two real bugs this E2E layer caught (not hypothetical)

- **Dev-mode CSP broke all client interactivity.** The Content-Security-Policy `script-src`
  omitted `'unsafe-eval'`, which `next dev` (HMR / React Fast Refresh) requires — so every page's
  client bundle failed to execute in local development (blank dropdowns, no interactivity). The
  production build doesn't use eval, so Docker/curl smoke tests never surfaced it. Fixed in
  `next.config.js` by adding `'unsafe-eval'` **only** when `NODE_ENV !== "production"`; the
  shipped production CSP stays strict (verified: the prod server serves the policy without
  `'unsafe-eval'` and hydrates with zero page errors).
- **Stale UI after verifying evidence.** Verifying evidence on the relationship/entity detail
  pages didn't refresh the server-rendered list, leaving a stale "Verify" button. Fixed by having
  `EvidenceList` call `router.refresh()` after any evidence mutation, not only on the global
  Evidence queue.
