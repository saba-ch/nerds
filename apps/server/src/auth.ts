import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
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
  logger: {
    log: (level, message, ...args) => {
      logger[level]({ source: "better-auth", args }, message);
    },
  },
});
