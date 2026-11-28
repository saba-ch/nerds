import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../env.ts";
import { logger } from "../logger.ts";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

// An idle connection that drops (Postgres restarting, for example) emits an
// error on the pool. Without a listener that would crash the process.
pool.on("error", (error) => {
  logger.error({ err: error }, "postgres pool error");
});

export const db = drizzle({ client: pool });
