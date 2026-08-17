# Deployment

## Target topology

```
Staff PC
   | HTTPS (LAN)
   v
Caddy (TLS front door, self-signed "tls internal")
   |
   v
Corporate Relationship Graph (Next.js, port 3000, host-only)
   |
   +---- PostgreSQL (port 5432, host-only)
```

Only Caddy is published to the LAN (ports 80/443). The app and database ports are bound to
`127.0.0.1` only — reachable from the host machine for debugging, never from another device on
the network. PostgreSQL is never exposed to the LAN directly.

## Local development

```bash
cp .env.example .env               # fill in DATABASE_URL / SESSION_SECRET
docker compose up -d db            # Postgres only
npm install
npm run prisma:migrate             # applies prisma/migrations/*
npm run seed:demo                  # optional — creates an Admin (PIN 1234) + demo entities
npm run dev
```

## Full stack (matches office deployment)

```bash
cp .env.example .env
# Set POSTGRES_PASSWORD and SESSION_SECRET to real random values before any non-dev use.
docker compose up -d
```

`docker-compose.yml` services:

| Service | Role | LAN-facing? |
|---|---|---|
| `db` | PostgreSQL 16 | No — `127.0.0.1` only |
| `app` | This application | No — `127.0.0.1` only |
| `caddy` | TLS reverse proxy | **Yes** — ports 80/443 |
| `backup` | Scheduled `pg_dump` (daily, 14d/8w/6mo retention) | No |

`scripts/docker-entrypoint.sh` runs `prisma migrate deploy` before `npm start` on every container
start — a fresh `db_data` volume has no schema until that runs, and this makes deploying a new
migration as simple as rebuilding and restarting the `app` container.

**Verified live** (not just written and assumed): a fresh `docker compose up -d db app caddy`
against an empty volume reached `app: healthy` and correctly applied
`20260817000000_init` (confirmed via `docker logs`), and `curl -k https://localhost/api/staff`
through Caddy's self-signed TLS returned a real (empty, pre-seed) JSON response — see the Final
Verification section of the implementation report for the full command transcript.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://crg_app:<password>@db:5432/corporate_relationship_graph?schema=public` inside Compose |
| `SESSION_SECRET` | Yes, no default | Session cookie HMAC key — the app throws at runtime if unset, deliberately no insecure fallback |
| `POSTGRES_PASSWORD` | Recommended | Defaults to a dev-only placeholder; override before any real use |
| `COOKIE_SECURE` | No (default `false`) | Set `true` only once Caddy's TLS is confirmed reachable — flipping it before then silently drops the session cookie on plain HTTP and locks staff out |
| `GRAPH_MAX_DEPTH` / `GRAPH_MAX_NODES` / `GRAPH_MAX_EDGES` | No | Lower the bounded-traversal defaults; cannot exceed the hard ceilings in `src/lib/graphLimits.ts` |

## TLS

Caddy issues its own local CA-signed certificate (`tls internal`, `Caddyfile`) — appropriate for a
LAN-only deployment with no public domain. Staff browsers will show a certificate warning on first
visit unless the office's IT imports Caddy's local CA root cert (stored in the `caddy_data`
volume) into staff machines' trust stores. This is a one-time, per-machine step, documented as a
known operational task (see "Known Risks" in the final implementation report) rather than solved
here — the master prompt's constraint against introducing unnecessary infrastructure argues
against also standing up a Let's Encrypt/ACME pipeline for a network with no public DNS.

## Backup and restore

`backup` service runs `pg_dump` daily into `./backups/db` (bind-mounted, not a named volume, so
staff can copy dump files onto a USB drive or network share for off-machine backup — that
off-machine copy step is manual and intentionally not automated, per the same
no-unnecessary-infrastructure principle). Dumps are produced with `--clean --if-exists`
(`POSTGRES_EXTRA_OPTS` in `docker-compose.yml`) so a restore is **idempotent** — it drops each
object before recreating it, and restores correctly whether the target database is empty or
already has the schema.

The daily/weekly/monthly rotation writes gzipped dumps to
`./backups/db/{daily,weekly,monthly,last}/` — `*-latest.sql.gz` in each is a symlink to the newest.

**Restore** (manual, run on the office server):

```bash
docker compose stop app
gunzip -c ./backups/db/daily/corporate_relationship_graph-latest.sql.gz \
  | docker compose exec -T db psql -U crg_app -d corporate_relationship_graph
docker compose start app
```

**This procedure has been executed and verified in this environment** (`scripts/restore-drill.sh`)
against a populated database: 5 entities / 5 relationships / 4 evidence / 23 audit rows survived a
full `TRUNCATE`-then-restore with zero errors, and — critically — the append-only `audit_log`
trigger and the CHECK constraints were confirmed still active and enforcing after the restore (a
restore that silently dropped them would be worse than no restore). Re-run `scripts/restore-drill.sh`
periodically as a live backup-integrity check.

> **Important restore caveat, found during the drill:** a *plain* `pg_dump` (without
> `--clean --if-exists`) only restores cleanly into a **truly empty** database; restoring it over
> an existing schema silently loses rows to FK-order/constraint conflicts. The `--clean --if-exists`
> option configured on the `backup` service is what makes the one-line restore above safe in
> either case. If you ever restore a dump produced *without* that option, first drop and recreate
> an empty database (`DROP DATABASE` / `CREATE DATABASE`) and restore into that.

## Logs and restart policy

All services use `restart: unless-stopped` and a capped `json-file` log driver (10MB × 3 files per
service) so container logs cannot grow unbounded on the host disk over months of uptime.
`docker compose logs -f app` for live application logs.

## Health check

`GET /api/health` is unauthenticated (bypasses session middleware) and checks both process
liveness and DB connectivity (`SELECT 1`) — a plain "container is running" check would miss a
DB-connectivity failure while the process still looks healthy. Used by `docker-compose.yml`'s
`app` healthcheck.
