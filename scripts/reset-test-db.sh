#!/bin/sh
# Truncates all tables against DATABASE_URL before the test suite runs, so
# each `npm test` run starts from a clean, real Postgres — not a mocked
# database (mocked-vs-real divergence is exactly what this project's tests
# must not risk, given how much of the domain logic lives in DB CHECK
# constraints/triggers, not just application code).
set -e
# npm/vitest don't export .env into the shell environment themselves (only
# Prisma's own dotenv loader sees it) — export it here explicitly so the
# psql call below can see DATABASE_URL too.
if [ -f .env ]; then
  export $(grep -v '^#' .env | grep '=' | xargs)
fi
npx prisma migrate deploy
# Strip Prisma-only query params (?schema=public) — libpq's URI parser
# rejects "schema" as an unknown parameter.
PSQL_URL=$(echo "$DATABASE_URL" | cut -d'?' -f1)
psql "$PSQL_URL" -c "TRUNCATE audit_log, evidence, relationship, entity, staff CASCADE;"
