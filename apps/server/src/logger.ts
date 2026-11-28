import { createMiddleware } from "hono/factory";
import type { RequestIdVariables } from "hono/request-id";
import pino from "pino";
import { env } from "./env.ts";

export const logger = pino({
  level: env.LOG_LEVEL ?? (env.NODE_ENV === "test" ? "silent" : "info"),
  // JSON lines in production; readable lines while developing.
  ...(env.NODE_ENV === "development" && {
    transport: { target: "pino-pretty" },
  }),
});

/** Logs one line per request. Needs the requestId middleware before it. */
export const requestLogger = createMiddleware<{
  Variables: RequestIdVariables;
}>(async (c, next) => {
  const start = performance.now();
  await next();
  logger.info(
    {
      requestId: c.get("requestId"),
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round(performance.now() - start),
    },
    "request",
  );
});
