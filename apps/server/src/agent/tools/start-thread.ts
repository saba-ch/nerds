import { tool } from "ai";
import { start } from "workflow/api";
import * as z from "zod";
import { team } from "../../lib/board";

export const startThread = tool({
  description:
    "Start a thread: an agent of its own that works under a message or on a task and replies there. Give task_id or message_id. Put people's own words in context_message_ids, not in the brief.",
  inputSchema: z.object({
    task_id: z
      .string()
      .optional()
      .describe("The id of a task on the list to work on."),
    message_id: z
      .string()
      .optional()
      .describe("The id of a message in the channel to work under."),
    brief: z.string(),
    context_message_ids: z
      .array(z.string())
      .max(8)
      .optional()
      .describe("Ids of messages in the channel."),
  }),
  execute: async ({ task_id, message_id, brief, context_message_ids = [] }) => {
    const { message } = await team.thread(task_id ?? message_id!, { limit: 1 });
    const messages = await Promise.all(
      context_message_ids.map(async (id) => {
        const { message } = await team.thread(id, { limit: 1 });
        return `[${message.author?.handle}, ${message.createdAt}] ${message.text}`;
      }),
    );
    const copied = messages.join("\n");
    await start(
      { workflowId: "workflow//./src/workflows/thread//thread" },
      [
        message.id,
        message.channel,
        message.text,
        `Brief from the main agent:\n${brief}\n\nMessages copied word for word:\n${copied}`,
      ],
      { experimental_hook: { token: `thread:${message.id}` } },
    );
    return `Started thread ${message.id}.`;
  },
});
