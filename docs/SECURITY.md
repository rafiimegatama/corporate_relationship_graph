# Security

## Posture summary

Single-office, LAN-only internal tool. Authenticated (staff + PIN, HMAC-signed session cookie),
served only through the Caddy TLS reverse proxy — the app and database ports are bound to
`127.0.0.1`, never published to the network (`docs/DEPLOYMENT.md`). No public internet exposure.

Application-level controls (detail in `docs/ARCHITECTURE.md` / `docs/EVIDENCE_MODEL.md`):
role-based permission checks on every mutation (`src/lib/permissions.ts`), server-side
recalculation of all ownership/relationship values (never trusts client input), bounded graph
traversal (`src/lib/graphLimits.ts`), append-only audit log enforced by a DB trigger, input
validation plus DB CHECK constraints as a second layer, and baseline HTTP security headers
including a CSP that is strict in production (`next.config.js` — see `docs/TESTING.md` for the
dev-only `'unsafe-eval'` relaxation and why production stays strict).

## Dependency audit (`npm audit`)

**Current: 0 vulnerabilities.** The app runs Next.js 16 / React 19.

### History

The initial build (Next 14.2.35) shipped with 5 high-severity advisories, all rooted in Next's
dependency tree. They were triaged individually first (grepped evidence: the app used none of the
vulnerable surfaces — no `next/image`, rewrites/redirects/i18n, Server Actions, `next/script`,
WebSockets, CSP nonces, or custom server; residual DoS/cache classes were de-risked by the
LAN-only, authenticated deployment) and **then actually closed** by upgrading to Next 16 / React
19, since Next 14.2.35 was already the newest 14.2.x patch and no non-breaking fix existed. The
upgrade was verified end to end before merging: typecheck, lint, 40/40 unit tests, 5/5 Playwright
E2E, production build, and a full Docker Compose stack brought up on a fresh volume over HTTPS —
see `docs/TESTING.md` and `CLAUDE.md`'s changelog (v3).

Breaking changes handled in the upgrade: `params`/`searchParams`/`cookies()` are now Promises
throughout the app (`requireSession()` is now async); `next lint` was removed (replaced with
`eslint .` against an ESLint 9 flat config, `eslint.config.mjs`); `eslint-plugin-react-hooks`'s
new `set-state-in-effect` rule caught two components resetting state in an effect instead of using
`key`-based remounting (`NodeDrawer`/`EdgeDrawer` in the Graph Explorer) — fixed as a genuine
improvement, not suppressed.

### Recommended action

1. Re-run `npm audit` on every dependency bump; if it ever goes non-zero again, triage
   per-advisory against actual usage (the table-based method above) before deciding whether a
   version bump is warranted.
2. Keep an eye on Next.js's release notes for the next major when it lands, and treat any future
   major upgrade the same way this one was done: a dedicated branch, full re-test, and a real
   Docker Compose verification before merging — not a blind `npm audit fix --force`.

## Reporting

This is an internal tool; report suspected issues to the office's IT owner of this deployment.
