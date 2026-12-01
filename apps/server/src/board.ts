import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { board } from "@vercel/board";
import { postgres } from "@vercel/board/backend-postgres";
import { auth } from "./auth";
import { pool } from "./db";
import { env } from "./env";

export const backend = postgres({
  pool,
  autoMigrate: true,
  blob: {
    put: async (key, data, contentType) => {
      await mkdir(dirname(join(env.BOARD_FILES_DIR, key)), { recursive: true });
      await writeFile(join(env.BOARD_FILES_DIR, key), data);
      await writeFile(join(env.BOARD_FILES_DIR, `${key}.type`), contentType);
    },
    get: async (key) => {
      try {
        const [data, contentType] = await Promise.all([
          readFile(join(env.BOARD_FILES_DIR, key)),
          readFile(join(env.BOARD_FILES_DIR, `${key}.type`), "utf8"),
        ]);
        return { data: new Uint8Array(data), contentType };
      } catch {
        return null;
      }
    },
  },
});

export const team = board({
  backend,
  url: new URL("/api/board", env.BETTER_AUTH_URL).href,
  basePath: "/api/board",
  authenticate: async (request) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user.username) return null;
    return {
      id: `nerds:user:${session.user.id}`,
      kind: "person",
      handle: session.user.username,
    };
  },
});
