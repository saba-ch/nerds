import { defineConfig } from "drizzle-kit";
import { env } from "./src/lib/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  schemaFilter: ["public"],
  tablesFilter: ["!a2_*", "!board_*"],
  dbCredentials: { url: env.DATABASE_URL },
});
