import { Hono } from "hono";
import { resumeHook } from "workflow/api";
import { HookNotFoundError } from "workflow/errors";
import { auth } from "../lib/auth";

export const stop = new Hono().post("/:session{.+}", async (c) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "unauthorized" }, 401);
  try {
    await resumeHook(`stop:${c.req.param("session")}`, {});
  } catch (error) {
    if (!HookNotFoundError.is(error)) throw error;
    return c.json({ stopped: false });
  }
  return c.json({ stopped: true });
});
