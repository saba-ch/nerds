import { tool } from "ai";
import { resumeHook } from "workflow/api";
import * as z from "zod";
import { team } from "../../lib/board";

export const messageThread = tool({
  description:
    "Send a private note to a thread's agent. People do not see it. Put people's own words in context_message_ids, not in text.",
  inputSchema: z.object({
    thread_id: z.string(),
    text: z.string().max(8000),
    context_message_ids: z
      .array(z.string())
      .max(8)
      .optional()
      .describe("Ids of messages in the channel."),
  }),
  execute: async ({ thread_id, text, context_message_ids = [] }) => {
    const messages = await Promise.all(
      context_message_ids.map(async (id) => {
        const { message } = await team.thread(id, { limit: 1 });
        return `[${message.author?.handle}, ${message.createdAt}] ${message.text}`;
      }),
    );
    const copied = messages.join("\n");
    await resumeHook(
      `thread:${thread_id}`,
      `Note from the main agent:\n${text}\n\nMessages copied word for word:\n${copied}`,
    );
    return "Sent.";
  },
});
