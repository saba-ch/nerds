import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import { env } from "./lib/env";
import { logger as pino } from "./lib/logger";
import { authHandler } from "./routes/auth";
import { boardApi } from "./routes/board";
import { health } from "./routes/health";
import { boardInspector } from "./routes/inspector";

// Keep these calls chained: a typed client reads the routes from the type of `app`.
export const app = new Hono()
  .use(logger())
  .use(requestId())
  .onError((error, c) => {
    pino.error({ err: error, requestId: c.get("requestId") }, "unhandled");
    return c.json({ error: "internal_error" }, 500);
  })
  .use("/api/*", cors({ origin: env.WEB_ORIGIN, credentials: true }))
  .route("/api/auth", authHandler)
  .route("/api/board", boardApi)
  .route("/board", boardInspector)
  .route("/health", health);

export type AppType = typeof app;
