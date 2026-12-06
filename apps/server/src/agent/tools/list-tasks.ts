import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const listTasks = tool({
  description:
    "List this channel's tasks, each with its state, and its result once completed.",
  inputSchema: z.object({}),
  contextSchema: z.object({ channel: z.string() }),
  execute: async (_input, { context }) => {
    const { tasks } = await team.tasks.list({
      channel: context.channel,
      state: "all",
    });
    return tasks
      .map(({ message }) => {
        const line = `[${message.id}] ${message.text} (${message.task?.state})`;
        return message.task?.result ? `${line} ${message.task.result}` : line;
      })
      .join("\n");
  },
});
