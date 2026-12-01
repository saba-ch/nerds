import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { username } from "better-auth/plugins";
import { db } from "./db";
import * as schema from "./db/schema";
import { env } from "./env";
import { logger } from "./logger";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.WEB_ORIGIN],
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  plugins: [username({ immutableUsername: true })],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (
        ctx.path === "/sign-up/email" &&
        (typeof ctx.body?.username !== "string" || !ctx.body.username)
      ) {
        throw new APIError("BAD_REQUEST", {
          message: "Username is required",
        });
      }
      if (
        ctx.path === "/update-user" &&
        ctx.body?.username !== undefined &&
        typeof ctx.body.username !== "string"
      ) {
        throw new APIError("BAD_REQUEST", {
          message: "Username must be a string",
        });
      }
    }),
  },
  logger: {
    log: (level, message, ...args) => {
      logger[level]({ source: "better-auth", args }, message);
    },
  },
});
