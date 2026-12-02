import { tool } from "ai";
import { start } from "workflow/api";
import * as z from "zod";
import { team } from "../../lib/board";

export const startThread = tool({
  description:
    "Start a thread: a job with its own agent that works on it and replies in its own thread. Put people's own words in context_message_ids, not in the brief.",
  inputSchema: z.object({
    title: z.string(),
    brief: z.string(),
    context_message_ids: z.array(z.string()).max(8).optional(),
  }),
  contextSchema: z.object({ channel: z.string() }),
  execute: async (
    { title, brief, context_message_ids = [] },
    { context, toolCallId },
  ) => {
    const { task } = await team
      .as("nerds-agent")
      .tasks.create(context.channel, { text: title, id: toolCallId });
    const messages = await Promise.all(
      context_message_ids.map(async (id) => (await team.thread(id)).message),
    );
    const copied = messages
      .map((m) => `[${m.author?.handle}, ${m.createdAt}] ${m.text}`)
      .join("\n");
    await start(
      { workflowId: "workflow//./src/workflows/thread//thread" },
      [
        task.id,
        `Brief from the main agent:\n${brief}\n\nMessages copied from the channel:\n${copied}`,
      ],
      { experimental_hook: { token: `thread:${task.id}` } },
    );
    return `Started thread ${task.id}.`;
  },
});
