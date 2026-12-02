import pino, { type DestinationStream } from "pino";
import { env } from "./env";

let stream: DestinationStream | undefined;
if (env.NODE_ENV === "development") {
  stream = (await import("pino-pretty")).default();
}

export const logger = pino(
  { level: env.LOG_LEVEL ?? (env.NODE_ENV === "test" ? "silent" : "info") },
  stream,
);
