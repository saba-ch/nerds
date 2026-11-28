import { serve } from "@hono/node-server";
import { app } from "./app.ts";
import { pool } from "./db/index.ts";
import { env } from "./env.ts";

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`server listening on http://localhost:${info.port}`);
});

function shutdown() {
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
