import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
}

export const pool = new Pool({
  connectionString: url,
  connectionTimeoutMillis: 5000,
});

// An idle connection that drops (Postgres restarting, for example) emits an
// error on the pool. Without a listener that would crash the process.
pool.on("error", (error) => {
  console.error("postgres pool error:", error.message);
});
export const db = drizzle({ client: pool });
