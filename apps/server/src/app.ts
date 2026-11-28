import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { db } from "./db/index.ts";
import { logger, requestLogger } from "./logger.ts";

export const app = new Hono()
  .use(requestId())
  .use(requestLogger)
  .onError((error, c) => {
    logger.error({ err: error, requestId: c.get("requestId") }, "unhandled");
    return c.json({ error: "internal_error" }, 500);
  })
  .get("/health", async (c) => {
    try {
      await db.execute(sql`select 1`);
      return c.json({ status: "ok" as const }, 200);
    } catch (error) {
      logger.warn({ err: error }, "health check failed");
      return c.json({ status: "database_unreachable" as const }, 503);
    }
  });
