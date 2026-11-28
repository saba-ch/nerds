# nerds

A pnpm workspace.

- `apps/server`: the backend. So far it holds the settings module (`src/env.ts`) and the database connection (Drizzle on Postgres).
- `compose.yaml`: Postgres for development, with its data in a named volume.

## Requirements

- Node 26
- pnpm 12
- Docker

## Setup

```sh
pnpm install
cp .env.example .env
pnpm db:up        # start Postgres and wait until it is healthy
pnpm db:migrate   # apply the migrations in apps/server/drizzle
```

## Settings

Every setting the server reads is declared in `apps/server/src/env.ts` and documented in `.env.example`. The server checks them all when it starts; if any is missing or wrong it lists them and exits. Nothing else in the server reads `process.env`.

## Commands

```sh
pnpm lint          # Biome: lint, format and import order, no changes written
pnpm format        # the same, fixing what it can
pnpm typecheck     # typecheck every app
pnpm test          # run every app's tests
pnpm db:generate   # write a migration from changes in apps/server/src/db/schema.ts
pnpm db:down       # stop Postgres (the data volume stays)
```
