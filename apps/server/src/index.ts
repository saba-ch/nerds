import { serve } from "@hono/node-server";
import { app } from "./app.ts";
import { pool } from "./db/index.ts";
import { env } from "./env.ts";
import { logger } from "./logger.ts";

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info({ port: info.port }, "server listening");
});

function shutdown() {
  logger.info("shutting down");
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
