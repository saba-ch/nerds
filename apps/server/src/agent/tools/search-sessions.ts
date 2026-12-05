import { tool } from "ai";
import { desc, ilike, sql } from "drizzle-orm";
import * as z from "zod";
import { team } from "../../lib/board";
import { db } from "../../lib/db";
import { agentEvent } from "../../lib/db/schema";

export const searchSessions = tool({
  description:
    "Search every session's events for a keyword: the main agents' and the threads' agents', what they were sent, wrote, ran and got back. Newest first. Each hit gives the session's id and title, the event's id and time, and the text around the match, taken from the event's JSON. A session id thread:<thread id> is a thread's agent; any other is a channel's main agent. Read on with list_events or get_event.",
  inputSchema: z.object({
    keyword: z.string().min(1),
    limit: z.number().min(1).max(20).default(10),
  }),
  execute: async ({ keyword, limit }) => {
    const events = await db
      .select()
      .from(agentEvent)
      .where(ilike(sql`${agentEvent.content}::text`, `%${keyword}%`))
      .orderBy(desc(agentEvent.id))
      .limit(limit);
    if (events.length === 0) return `No event contains "${keyword}".`;
    const hits = await Promise.all(
      events.map(async (event) => {
        const text = JSON.stringify(event.content);
        const start = text.toLowerCase().indexOf(keyword.toLowerCase());
        const snippet = text.slice(
          Math.max(0, start - 80),
          start + keyword.length + 80,
        );
        if (!event.sessionId.startsWith("thread:"))
          return `[${event.id}] ${event.at.toISOString()} session ${event.sessionId} "${event.sessionId}": …${snippet}…`;
        const { message } = await team.thread(
          event.sessionId.slice("thread:".length),
          { limit: 1 },
        );
        return `[${event.id}] ${event.at.toISOString()} session ${event.sessionId} "${message.text.slice(0, 80)}": …${snippet}…`;
      }),
    );
    return hits.join("\n");
  },
});
