import { tool } from "ai";
import { start } from "workflow/api";
import * as z from "zod";
import { team } from "../../lib/board";

export const startThread = tool({
  description:
    "Start a thread: a job with its own agent that works on it and replies in its own thread. Put people's own words in context_message_ids, not in the brief.",
  inputSchema: z.object({
    task: z
      .string()
      .optional()
      .describe("The id of a task on the list to start, instead of a new one."),
    title: z
      .string()
      .optional()
      .describe("A new task's title. Not needed with task."),
    brief: z.string(),
    context_message_ids: z
      .array(z.string())
      .max(8)
      .optional()
      .describe("Ids of messages in the channel."),
  }),
  contextSchema: z.object({ channel: z.string() }),
  execute: async (
    { task, title, brief, context_message_ids = [] },
    { context, toolCallId },
  ) => {
    let root: { id: string; text: string };
    if (task) {
      const thread = await team.thread(task, { limit: 1 });
      root = thread.message;
    } else {
      const created = await team
        .as("nerds-agent")
        .tasks.create(context.channel, { text: title ?? "", id: toolCallId });
      root = created.task;
    }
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
        root.id,
        context.channel,
        root.text,
        `Brief from the main agent:\n${brief}\n\nMessages copied word for word:\n${copied}`,
      ],
      { experimental_hook: { token: `thread:${root.id}` } },
    );
    return `Started thread ${root.id}.`;
  },
});
