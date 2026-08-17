# Corporate Relationship Graph

Standalone notary-office portal for mapping, searching, visualizing, verifying, and historically
tracking legal/corporate relationships between people, companies, legal entities, and
organizations — with temporal validity, evidence, verification, and a full audit trail.

See [`CLAUDE.md`](CLAUDE.md) for product boundary and design constraints, and
[`docs/`](docs/) for the full architecture and domain documentation.

## Quick start

```bash
cp .env.example .env   # then edit DATABASE_URL / SESSION_SECRET
docker compose up -d db
npm install
npm run prisma:migrate
npm run seed:demo       # optional demo data
npm run dev
```

Full stack (app + Postgres + Caddy TLS front door, matches office deployment):

```bash
docker compose up -d
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` / `npm start` | Production build/run |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `next lint` |
| `npm test` | vitest unit/service tests |
| `npm run prisma:migrate` | Apply Prisma migrations to `DATABASE_URL` |
| `npm run seed:demo` | Seed demo entities/relationships via real service calls (audit trail included) |

## What this app is not

Not an AML/CDD system, not a document/OCR/RAG system, not an accounting system. It references
those systems by external ID only. See `CLAUDE.md` §2.
