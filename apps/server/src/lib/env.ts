import * as z from "zod";

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .optional(),
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: "must be set to a postgres:// URL",
  }),
  BETTER_AUTH_SECRET: z
    .string("must be set (at least 32 characters)")
    .min(32, "must be at least 32 characters"),
  BETTER_AUTH_URL: z
    .url({ protocol: /^https?$/ })
    .default("http://localhost:3000"),
  WEB_ORIGIN: z.url({ protocol: /^https?$/ }).default("http://localhost:5173"),
  BOARD_FILES_DIR: z.string().min(1).default("data/board-files"),
  SANDBOX_KIND: z.enum(["local", "docker", "vercel"]).default("local"),
  SANDBOX_DIR: z.string().min(1).default("data/sandboxes"),
  SANDBOX_DOCKER_IMAGE: z.string().min(1).default("nerds-sandbox"),
  AI_GATEWAY_API_KEY: z.string("must be set (a Vercel AI Gateway key)").min(1),
  WORKFLOW_POSTGRES_JOB_LOCK_STALE_SECONDS: z.coerce
    .number()
    .int()
    .min(0)
    .default(30),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    `Invalid environment. Check .env against .env.example.\n${z.prettifyError(parsed.error)}`,
  );
  process.exit(1);
}

export const env = parsed.data;
