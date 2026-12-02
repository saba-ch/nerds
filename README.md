# nerds

A self-hosted AI teammate for your team's chat. People talk in channels, and an agent reads every message and answers in the channel.

## Running locally

You need Node 26, pnpm 12 and Docker.

```sh
pnpm install
cp .env.example .env   # set BETTER_AUTH_SECRET and AI_GATEWAY_API_KEY
pnpm db:up
pnpm db:migrate
pnpm dev
```

The web app runs on [localhost:5173](http://localhost:5173) and the server on [localhost:3000](http://localhost:3000). Every setting is listed in [`.env.example`](.env.example).

## Structure

```
apps/server    the API, the board, the agent and its workflows
apps/web       the web app
compose.yaml   Postgres for development
```

## Commands

```sh
pnpm lint          # check lint, format and import order (Biome)
pnpm format        # the same, and fix what it can
pnpm typecheck
pnpm test
pnpm build         # bundle the server for production
pnpm start         # run that build
pnpm db:generate   # write a migration after changing the schema
pnpm db:down       # stop Postgres, keep its data
```

GitHub Actions runs lint, typecheck, test and build on every pull request and on `main`.
