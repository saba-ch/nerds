import { serve } from "@hono/node-server";
import { getRun } from "workflow/api";
import { app } from "./app";
import { backend, team } from "./lib/board";
import { pool } from "./lib/db";
import { env } from "./lib/env";
import { logger } from "./lib/logger";
import { world } from "./lib/workflow";

try {
  const client = await pool.connect();
  client.release();
} catch (error) {
  logger.fatal(
    { err: error },
    "Cannot connect to the database. Is Postgres running (pnpm db:up) and is DATABASE_URL right?",
  );
  process.exit(1);
}

while (true) {
  const { data } = await world.runs.list({
    status: "running",
    resolveData: "none",
  });
  if (data.length === 0) break;
  for (const run of data) await getRun(run.runId).cancel();
}

await team.createChannel("general");

const server = serve(
  { fetch: app.fetch, hostname: env.HOST, port: env.PORT },
  (info) => {
    logger.info({ host: info.address, port: info.port }, "server listening");
  },
);

await world.start();

// Graceful shutdown: stop the workflow worker while the server can still answer its deliveries, then stop taking
// requests, let in-flight ones finish, stop the board's timers, close the pool, exit.
// The board's event streams never finish on their own, so what is still open after a second is cut.
async function shutdown() {
  logger.info("shutting down");
  await world.close?.();
  server.close(() => {
    backend
      .close()
      .then(() => pool.end())
      .finally(() => process.exit(0));
  });
  setTimeout(() => {
    if ("closeAllConnections" in server) server.closeAllConnections();
  }, 1000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
