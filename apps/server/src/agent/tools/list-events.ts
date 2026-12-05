import { tool } from "ai";
import { and, asc, eq, gt } from "drizzle-orm";
import * as z from "zod";
import { db } from "../../lib/db";
import { agentEvent } from "../../lib/db/schema";

export const listEvents = tool({
  description:
    "Read what an agent did in one session, oldest first. A thread's session id is thread:<thread id>; a channel's main agent's is the channel's name. An event is the prompt that started a turn or one step of the agent, and holds parts: text, tool-call (with its input), tool-result (its output) or tool-error. One line per part, starting with the event's id and time. Long parts are cut short; get_event gives an event whole. A step is listed once it has ended. To read on, pass the last event id you saw as after.",
  inputSchema: z.object({
    session_id: z.string(),
    type: z
      .enum(["text", "tool-call", "tool-result", "tool-error"])
      .optional()
      .describe("Only parts of this type. Leave out for all."),
    after: z
      .number()
      .optional()
      .describe("An event id. Events after it are returned."),
    limit: z.number().min(1).max(100).default(50).describe("Events per call."),
  }),
  execute: async ({ session_id, type, after, limit }) => {
    const events = await db
      .select()
      .from(agentEvent)
      .where(
        and(
          eq(agentEvent.sessionId, session_id),
          after ? gt(agentEvent.id, after) : undefined,
        ),
      )
      .orderBy(asc(agentEvent.id))
      .limit(limit);
    const lines = events.flatMap((event) =>
      event.content
        .filter((part) => !type || part.type === type)
        .map((part) => {
          const text = part.type === "text" ? part.text : undefined;
          const input = part.type === "tool-call" ? part.input : undefined;
          const output = part.type === "tool-result" ? part.output : undefined;
          const error = part.type === "tool-error" ? part.error : undefined;
          const value = (
            text ?? JSON.stringify(input ?? output ?? error ?? part)
          ).replaceAll("\n", " ");
          const shown =
            value.length > 300
              ? `${value.slice(0, 300)}… (${value.length} characters; get_event ${event.id} gives the event whole)`
              : value;
          return `[${event.id}] ${event.at.toISOString()} ${part.type}${"toolName" in part ? ` ${part.toolName}` : ""}: ${shown}`;
        }),
    );
    const end =
      events.length < limit
        ? "End of the events so far."
        : `There may be more: call again with after ${events.at(-1)?.id}.`;
    return [...lines, end].join("\n");
  },
});
