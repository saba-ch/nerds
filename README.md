# nerds

A pnpm workspace.

- `apps/server`: the backend. Hono on Node, with Drizzle on Postgres. `GET /health` checks the database.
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
pnpm dev          # start Postgres and every app; the server is on http://localhost:3000
```

The server checks its settings when it starts. If one is missing or wrong it prints which and exits.

## Commands

```sh
pnpm lint          # Biome: lint, format and import order, no changes written
pnpm format        # the same, fixing what it can
pnpm typecheck     # typecheck every app
pnpm test          # run every app's tests (needs Postgres running)
pnpm db:generate   # write a migration from changes in apps/server/src/db/schema.ts
pnpm db:down       # stop Postgres (the data volume stays)
```
