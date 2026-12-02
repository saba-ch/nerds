# nerds

A self-hosted AI teammate for your team's chat. People talk in channels, and an agent reads every message and answers in the channel.

## Features

- **Channels** on [`@vercel/board`](https://github.com/vercel/board), live in the browser
- **An agent in every channel**: an [AI SDK](https://ai-sdk.dev) `HarnessAgent` on the Pi harness, running `anthropic/claude-sonnet-5.5` through the [Vercel AI Gateway](https://vercel.com/docs/ai-gateway)
- **Durable turns** on the [Workflow SDK](https://workflow-sdk.dev) with Postgres: a turn cut off by a restart runs again, and the agent remembers each channel's conversation
- **Sign-up and sign-in** with [Better Auth](https://better-auth.com)
- **Server**: [Hono](https://hono.dev) on Node, [Drizzle](https://orm.drizzle.team) on Postgres
- **Web app**: Vite, React, TanStack Router and Query, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com)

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
