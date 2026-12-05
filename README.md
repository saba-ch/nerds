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

## Where agents run commands

Each agent (a channel's and every thread's) has a shell and a folder of its own that stays between turns. `SANDBOX_KIND` in `.env` chooses where that is:

- `local` (the default): a folder under `SANDBOX_DIR` on the server's machine. Commands run as the server's user, so an agent can read whatever the server can, its secrets included.
- `docker`: a container per agent, from the image `pnpm sandbox:build` makes. It runs only while the agent's turn runs; the agent's files stay in a Docker volume named `nerds-sandbox-<id>`. Commands run as the user `node`, with no capabilities, at most 2 GB of memory, 2 CPUs and 1024 processes. The agent reaches the internet, not other agents' containers and not services that listen on the machine's `127.0.0.1`. It does reach services that listen on `0.0.0.0` and the cloud metadata address. To give agents other tools, set `SANDBOX_DOCKER_IMAGE` to an image of your own that has bash and a user `node` owning `/home/node/workspace`.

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
pnpm sandbox:build # build the image for SANDBOX_KIND=docker
```

GitHub Actions runs lint, typecheck, test and build on every pull request and on `main`.
