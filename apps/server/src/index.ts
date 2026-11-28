import { serve } from "@hono/node-server";
import { app } from "./app";
import { pool } from "./db";
import { env } from "./env";
import { logger } from "./logger";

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

const server = serve(
  { fetch: app.fetch, hostname: env.HOST, port: env.PORT },
  (info) => {
    logger.info({ host: info.address, port: info.port }, "server listening");
  },
);

// Graceful shutdown: stop taking requests, let in-flight ones finish, close the pool, exit.
function shutdown() {
  logger.info("shutting down");
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
