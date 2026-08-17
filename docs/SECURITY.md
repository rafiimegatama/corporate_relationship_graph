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

## Dependency audit triage (`npm audit`)

As of this build: **5 high-severity advisories, 0 critical**, all rooted in `next@14.2.35` and its
dependency tree (`postcss`, `glob`, `@next/eslint-plugin-next`/`eslint-config-next`).

- The app is already on the **newest 14.2.x patch** (14.2.35). No non-breaking fix exists — the
  only remediation `npm audit fix` offers is a **major-version bump to Next 16**
  (`isSemVerMajor: true`), which is out of scope for this build without a dedicated upgrade +
  full re-test pass.
- `postcss` / `glob` / the eslint plugin are **build/dev-time** dependencies, not shipped in the
  runtime image (the production Docker image installs `--omit=dev`). The `postcss` advisory is a
  source-map/`sourceMappingURL` attack that requires running postcss over **untrusted CSS input**;
  this app builds only its own first-party CSS.

### Runtime (`next`) advisories vs. this app's actual surface

The `next` advisories were triaged individually against features this app uses. Grepped evidence
(`docs/TESTING.md` records the commands): **no `next/image`, no `next.config` rewrites/redirects/
i18n, no Server Actions (`'use server'`), no `next/script`, no WebSockets, no CSP nonces, no custom
server.**

| Advisory class | Applies here? | Why |
|---|---|---|
| Image Optimizer / `next/image` (DoS, cache growth, SSRF, remotePatterns) | **No** | App uses no `next/image` and configures no `images`/`remotePatterns` |
| Rewrites SSRF / request smuggling in rewrites | **No** | No `rewrites` configured |
| Server Actions (DoS, SSRF, unbounded payload, endpoint disclosure) | **No** | App uses API routes, not Server Actions (`'use server'` absent) |
| Pages Router + i18n middleware bypass | **No** | App Router only, no i18n, no Pages Router |
| CSP-nonce XSS / `beforeInteractive` script XSS | **No** | App uses no CSP nonce and no `next/script` |
| WebSocket-upgrade SSRF | **No** | App opens no WebSockets |
| RSC / Server-Component DoS and cache-poisoning/cache-confusion | **Reduced** | DoS/cache classes only; app is LAN-only, authenticated, single-office, behind Caddy — no anonymous internet traffic to weaponize these, worst realistic case is a self-inflicted DoS by an authenticated staff member |

**Conclusion:** none of the advisories map to a feature this app exposes to untrusted input, and
the residual DoS/cache classes are materially de-risked by the LAN-only, authenticated deployment.
The advisories are **acknowledged, not silently fixed** — the correct remediation (Next 16 major
upgrade) is tracked as future work with its own testing pass rather than rushed into this build.

### Recommended action

1. Keep `next` pinned at the latest 14.2.x patch; re-run `npm audit` whenever bumping.
2. Plan a deliberate Next 16 upgrade (major) as a separate change with a full re-test (unit + E2E +
   Docker) — do not `npm audit fix --force` blindly, since it changes framework majors.
3. Re-run this triage after any dependency change; add any newly-applicable advisory to the table
   above with its verdict.

## Reporting

This is an internal tool; report suspected issues to the office's IT owner of this deployment.
