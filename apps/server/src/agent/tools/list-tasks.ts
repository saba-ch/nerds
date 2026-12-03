import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const listTasks = tool({
  description: "List this channel's open tasks.",
  inputSchema: z.object({}),
  contextSchema: z.object({ channel: z.string() }),
  execute: async (_input, { context }) => {
    const { tasks } = await team.tasks.list({ channel: context.channel });
    return tasks
      .map(
        ({ message }) =>
          `[${message.id}] ${message.text} (${message.task?.state})`,
      )
      .join("\n");
  },
});
