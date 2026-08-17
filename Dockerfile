# Multi-stage build for the Next.js app. Paired with docker-compose.yml,
# which also runs PostgreSQL — nothing needs to be installed on the host
# beyond Docker itself (CLAUDE.md §4/§6, docs/DEPLOYMENT.md).
#
# node:20-alpine is pinned by digest in all 4 stages below (image:tag@sha256:...,
# tag kept alongside for readability) so a floating tag can't silently
# resolve to a different build between two `--no-cache` rebuilds months
# apart. To refresh deliberately: `docker pull node:20-alpine && docker
# inspect node:20-alpine --format='{{index .RepoDigests 0}}'`, then update
# all 4 occurrences here together and re-verify `docker build` before
# deploying.

FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293 AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293 AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Lean, prod-only node_modules — separate from `builder`, which needs the
# rest of devDependencies (typescript/tailwindcss/vitest/eslint) to build.
# The Prisma CLI itself IS kept here (unlike other devDependencies)
# because scripts/docker-entrypoint.sh runs `prisma migrate deploy` at
# container startup — a fresh `db_data` volume has no schema until that
# runs. The generated Prisma Client code (node_modules/.prisma, written by
# `prisma generate` against this same CLI version during `builder`) is
# copied in separately below rather than regenerated here.
FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293 AS prod-deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev && npm install prisma@5.20.0 --no-save

FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293 AS runner
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/public ./public
COPY scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh
RUN chmod +x ./scripts/docker-entrypoint.sh
EXPOSE 3000
CMD ["sh", "./scripts/docker-entrypoint.sh"]
