import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "./db/index.ts";

export const app = new Hono().get("/health", async (c) => {
  try {
    await db.execute(sql`select 1`);
    return c.json({ status: "ok" as const }, 200);
  } catch {
    return c.json({ status: "database_unreachable" as const }, 503);
  }
});
