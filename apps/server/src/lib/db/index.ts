import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../env";
import { logger } from "../logger";
import { authRelations } from "./schema";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

// Without this listener, a dropped idle connection crashes the process.
pool.on("error", (error) => {
  logger.error({ err: error }, "postgres pool error");
});

export const db = drizzle({ client: pool, relations: authRelations });
