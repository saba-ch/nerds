import { serve } from "@hono/node-server";
import { app } from "./app";
import { pool } from "./db";
import { env } from "./env";

try {
  const client = await pool.connect();
  client.release();
} catch (error) {
  console.error(
    "Cannot connect to the database. Is Postgres running (pnpm db:up) and is DATABASE_URL right?",
    error,
  );
  process.exit(1);
}

const server = serve(
  { fetch: app.fetch, hostname: env.HOST, port: env.PORT },
  (info) => {
    console.log(`server listening on http://${info.address}:${info.port}`);
  },
);

// Graceful shutdown: stop taking requests, let in-flight ones finish, close the pool, exit.
function shutdown() {
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
