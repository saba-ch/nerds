# nerds

A pnpm workspace.

- `apps/server`: the backend. Hono on Node, with Drizzle on Postgres. `GET /health` says the server is up. When it starts, the server connects to Postgres once and refuses to start if it cannot. Better Auth serves email and password sign-up, sign-in, sign-out and session under `/api/auth`. The sign-up page asks for a username (Better Auth's username plugin), which is unique and stored in lowercase; the sign-in page is by email. The board (`@vercel/board`) is mounted at `/api/board` and answers signed-in users as board persons, with their username as handle. It keeps its data in the same Postgres database, in tables of its own (`a2_*`, `board_*`) that it creates when the server starts, not through `pnpm db:migrate`, and attached files in the folder `BOARD_FILES_DIR` names. In development, the board's inspector is at `/board` for a signed-in user. The Workflow SDK runs durable workflows from `src/workflows` on the Postgres World (`@workflow/world-postgres`), in the same database, in schemas of its own (`workflow`, `workflow_drizzle`, `graphile_worker`) that `pnpm db:migrate` creates. The server starts the World's worker when it starts, and the worker delivers its jobs to `POST /.well-known/workflow/v1/flow` on the server itself, so that route must not be reachable from outside. The agent answers in every channel: each top-level post by a person is delivered to the channel's workflow run (`src/workflows/channel.ts`), one run per channel, started on the channel's first post. The run takes the posts one at a time and answers each with a turn of the agent in `src/agent` (a `HarnessAgent` on the Pi harness, `anthropic/claude-sonnet-5.5` through the Vercel AI Gateway, with an in-process just-bash sandbox). A turn runs inside one workflow step for up to 120 seconds, then goes on in the next step. It ends when the model answers without calling a tool, or calls `no_reply`. A server stopped in the middle of a turn runs that turn again from its start when it is back. Files the agent writes in the sandbox last until the end of the turn. People see only what the agent posts with its `post_message` tool, as the board profile `nerds-agent`. It remembers a channel's conversation: after each turn the run stores the harness's resume state in the table `agent_session`, one row per channel, and the next turn starts from it, also after a restart and in a new run.
- `apps/web`: the web app. Vite and React, TanStack Router with file-based routes in `src/routes`, Tailwind CSS and shadcn/ui (Base UI, the `nova` preset). It has sign-up and sign-in pages and a signed-in home page; visitors who are not signed in are sent to `/sign-in`. `src/api.ts` holds a typed client for the server's own routes (Hono's `hc`), whose types come straight from the server with no code generation. TanStack Query's provider is set up in `src/main.tsx`; nothing queries through it yet. Components added with `pnpm dlx shadcn@4.23.1 add <name>` land in `src/components/ui`.
- `compose.yaml`: Postgres for development, with its data in a named volume.

## Requirements

- Node 26
- pnpm 12
- Docker

## Setup

```sh
pnpm install
cp .env.example .env   # then set in it: BETTER_AUTH_SECRET (openssl rand -base64 32) and AI_GATEWAY_API_KEY
pnpm db:up        # start Postgres and wait until it is healthy
pnpm db:migrate   # apply the migrations in apps/server/drizzle, then the Workflow World's own
pnpm dev          # start Postgres and every app; the server is on http://localhost:3000, the web app on http://localhost:5173
```

## Settings

Every setting the server reads is declared in `apps/server/src/lib/env.ts` and documented in `.env.example`. The server checks them all when it starts; if any is missing or wrong it lists them and exits. Nothing else in the server reads `process.env`.

## Logs

The server logs through Pino to stdout: one JSON object per line, nothing under test. `pnpm dev` pipes them through pino-pretty, which prints readable lines. Each request gets an id (returned as `X-Request-Id`) and one log line.

## Development and production

In development the server runs through tsx in watch mode. For production, `pnpm build` bundles it with esbuild into one file and `pnpm start` runs that file with plain Node. Both resolve imports the same way, so imports are written without file extensions or `/index`.

Workflows are compiled by `apps/server/workflow.build.ts` (`pnpm workflow:build`), which `pnpm dev`, `pnpm build` and `pnpm test` run first. It writes `apps/server/.workflow` (git-ignored): `flow.mjs`, the handler behind the flow route with the workflow code in it, and `__step_registrations.mjs`, the step functions. Packages and the files in `src/lib` stay out of both: a step imports them like the rest of the server does. The watch mode does not rebuild: after changing a file in `src/workflows` or a step in `src/agent`, start `pnpm dev` again. The server starts a channel's run by the workflow's id, which the build makes from the file's path and the function's name (`workflow//./src/workflows/channel//channel`). `"sideEffects": false` in `apps/server/package.json` would drop the steps from the built server.

## Commands

```sh
pnpm lint          # Biome: lint, format and import order, no changes written
pnpm format        # the same, fixing what it can
pnpm typecheck     # typecheck every app
pnpm test          # run every app's tests
pnpm build         # bundle the server into apps/server/dist (esbuild)
pnpm start         # run that build with Node; this is the production path
pnpm db:generate   # write a migration from changes in apps/server/src/lib/db/schema.ts
pnpm --filter @nerds/server auth:generate   # rewrite Better Auth's tables in src/lib/db/auth-schema.ts after changing its config
pnpm db:down       # stop Postgres (the data volume stays)
```
