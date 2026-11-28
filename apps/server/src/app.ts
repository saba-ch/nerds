import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import { auth } from "./auth";
import { env } from "./env";
import { logger as pino } from "./logger";
import { health } from "./routes/health";

// Keep these calls chained: a typed client reads the routes from the type of `app`.
export const app = new Hono()
  .use(logger())
  .use(requestId())
  .onError((error, c) => {
    pino.error({ err: error, requestId: c.get("requestId") }, "unhandled");
    return c.json({ error: "internal_error" }, 500);
  })
  .use("/api/*", cors({ origin: env.WEB_ORIGIN, credentials: true }))
  .all("/api/auth/*", (c) => auth.handler(c.req.raw))
  .route("/health", health);

export type AppType = typeof app;
