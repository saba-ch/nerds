import { inspector } from "@vercel/board/inspect";
import { Hono } from "hono";
import { auth } from "../auth";
import { team } from "../board";
import { env } from "../env";

const inspect = inspector({ board: team, basePath: "/board" });

export const boardInspector = new Hono().all("/*", async (c) => {
  if (env.NODE_ENV !== "development") return c.notFound();
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "unauthorized" }, 401);
  return inspect(c.req.raw);
});
