import { defineConfig } from "drizzle-kit";
import { env } from "./src/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  tablesFilter: ["!a2_*", "!board_*"],
  dbCredentials: { url: env.DATABASE_URL },
});
