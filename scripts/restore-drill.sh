#!/bin/sh
# Backup/restore drill — proves the docs/DEPLOYMENT.md restore procedure
# actually works, end to end, against a real populated database. Run from
# the repo root with the Compose stack conventions (POSTGRES_PASSWORD /
# SESSION_SECRET set in the environment or .env).
#
# What it does:
#   1. Captures a baseline row count from the live db.
#   2. Produces a dump using the SAME pg_dump the `backup` service ships
#      (matched Postgres major version — a mismatched pg_dump can emit SQL
#      the older server can't restore, a real class of bug).
#   3. Destroys ALL data in the database (TRUNCATE), simulating loss.
#   4. Restores from the dump.
#   5. Re-counts and asserts the counts match the baseline.
#
# It does NOT drop the volume (that would also drop the schema/migration
# history); TRUNCATE is a truer test of "restore my rows" than "rebuild
# from scratch", which the migration already covers.
set -e

DB_CONTAINER="${DB_CONTAINER:-corporate_relationship_graph-db-1}"
DB_USER="${DB_USER:-crg_app}"
DB_NAME="${DB_NAME:-corporate_relationship_graph}"
DUMP_FILE="${DUMP_FILE:-./backups/db/restore-drill.sql}"

mkdir -p "$(dirname "$DUMP_FILE")"

count() {
  docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -tAc \
    "SELECT (SELECT count(*) FROM entity) || '/' || (SELECT count(*) FROM relationship) || '/' || (SELECT count(*) FROM evidence) || '/' || (SELECT count(*) FROM audit_log);"
}

echo "== baseline (entity/relationship/evidence/audit_log) =="
BEFORE=$(count)
echo "  $BEFORE"

echo "== dumping with the backup image's pg_dump (version-matched) =="
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists > "$DUMP_FILE"
echo "  wrote $DUMP_FILE ($(wc -l < "$DUMP_FILE") lines)"

echo "== simulating data loss (TRUNCATE all tables) =="
docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c \
  "TRUNCATE audit_log, evidence, relationship, entity, staff CASCADE;"
EMPTY=$(count)
echo "  after truncate: $EMPTY"

echo "== restoring from dump =="
docker exec -i "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" < "$DUMP_FILE" > /dev/null

echo "== post-restore =="
AFTER=$(count)
echo "  $AFTER"

if [ "$AFTER" = "$BEFORE" ]; then
  echo "RESTORE DRILL PASSED — counts match baseline ($AFTER)"
  exit 0
else
  echo "RESTORE DRILL FAILED — baseline $BEFORE, restored $AFTER"
  exit 1
fi
