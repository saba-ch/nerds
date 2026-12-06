import { tool } from "ai";
import { eq } from "drizzle-orm";
import * as z from "zod";
import { db } from "../../lib/db";
import { agentEvent } from "../../lib/db/schema";

export const getEvent = tool({
  description:
    "Open one event whole, by its id from list_events or search_sessions: the row as JSON, nothing cut.",
  inputSchema: z.object({ event_id: z.number() }),
  execute: async ({ event_id }) => {
    const [event] = await db
      .select()
      .from(agentEvent)
      .where(eq(agentEvent.id, event_id));
    return JSON.stringify(event);
  },
});
