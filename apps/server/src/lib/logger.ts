import pino from "pino";
import { env } from "./env";

export const logger = pino(
  { level: env.LOG_LEVEL ?? (env.NODE_ENV === "test" ? "silent" : "info") },
  env.NODE_ENV === "development"
    ? (await import("pino-pretty")).default()
    : undefined,
);
