#!/bin/sh
# Applies any pending Prisma migrations before the app starts serving
# traffic — a fresh `db_data` volume (first `docker compose up`, or a
# restore from an empty volume) has no schema at all until this runs.
# `docker-compose.yml`'s `depends_on: db: condition: service_healthy`
# guarantees Postgres itself is accepting connections by the time this
# runs, but does not create the schema — that is this script's job.
set -e
npx prisma migrate deploy
exec npm start
