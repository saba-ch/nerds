import { Hono } from "hono";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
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
  .route("/health", health);
