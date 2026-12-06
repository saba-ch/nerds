import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { board } from "@vercel/board";
import { postgres } from "@vercel/board/backend-postgres";
import { resumeHook, start } from "workflow/api";
import { HookConflictError } from "workflow/errors";
import { auth } from "./auth";
import { pool } from "./db";
import { env } from "./env";
import { WebProvider } from "./web-provider";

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
  sync: {
    web: new WebProvider(async (sync) => {
      if (sync.direction === "out" && sync.target === null)
        await sync.start(`${sync.message.channel}:${sync.message.id}`);
    }),
  },
  watch: {
    channel: {
      tail: "",
      run: async ({ event }) => {
        if (
          event.type !== "message.posted" ||
          event.message?.re !== null ||
          event.actor?.kind !== "person"
        )
          return;
        // message.posted comes before task.created, so read the root to see if this post is a task.
        const { message } = await team.thread(event.message.id, { limit: 1 });
        if (message.task) return;
        const token = `channel:${event.message.channel}`;
        try {
          await start(
            { workflowId: "workflow//./src/workflows/channel//channel" },
            [event.message.channel],
            { experimental_hook: { token } },
          );
        } catch (error) {
          if (!HookConflictError.is(error)) throw error;
        }
        await resumeHook(token, {
          id: event.message.id,
          author: event.actor.handle,
          text: event.message.text,
        });
      },
    },
    thread: {
      tail: "",
      run: async ({ event }) => {
        if (
          event.type !== "message.posted" ||
          !event.message ||
          event.message.re === null ||
          event.actor?.kind !== "person"
        )
          return;
        const { message } = await team.thread(event.message.re, { limit: 1 });
        const token = `thread:${message.id}`;
        const prompt = `[${event.message.id}] ${event.actor.handle}: ${event.message.text}`;
        try {
          await start(
            { workflowId: "workflow//./src/workflows/thread//thread" },
            [message.id, message.channel, message.text, prompt],
            { experimental_hook: { token } },
          );
        } catch (error) {
          if (!HookConflictError.is(error)) throw error;
          await resumeHook(token, prompt);
        }
      },
    },
    task: {
      tail: "",
      run: async ({ event }) => {
        if (event.type !== "task.created" || event.actor?.kind !== "person")
          return;
        const { message } = await team.thread(event.payload.id, { limit: 1 });
        await start(
          { workflowId: "workflow//./src/workflows/thread//thread" },
          [
            message.id,
            message.channel,
            message.text,
            `Task added by ${event.actor.handle}:\n${message.text}`,
          ],
          { experimental_hook: { token: `thread:${message.id}` } },
        );
      },
    },
    report: {
      tail: "--by @nerds-agent",
      run: async ({ event }) => {
        if (
          event.type !== "message.posted" ||
          !event.message ||
          event.message.re === null
        )
          return;
        const { message } = await team.thread(event.message.re, { limit: 1 });
        const token = `channel:${event.message.channel}`;
        try {
          await start(
            { workflowId: "workflow//./src/workflows/channel//channel" },
            [event.message.channel],
            { experimental_hook: { token } },
          );
        } catch (error) {
          if (!HookConflictError.is(error)) throw error;
        }
        await resumeHook(token, {
          id: event.message.id,
          author: `thread "${message.text}" (${message.id})`,
          text: event.message.text,
        });
      },
    },
  },
});
