import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const listTasks = tool({
  description:
    "List this channel's tasks, each with its state. A blocked one also says what it waits for, needs_input (a reply) or awaiting_approval (a person to mark it done), and its note; a completed one, its result.",
  inputSchema: z.object({}),
  contextSchema: z.object({ channel: z.string() }),
  execute: async (_input, { context }) => {
    const { tasks } = await team.tasks.list({
      channel: context.channel,
      state: "all",
    });
    return tasks
      .map(({ message }) =>
        [
          `[${message.id}] ${message.text} (${message.task?.state})`,
          message.task?.blocked?.kind,
          message.task?.blocked?.reason,
          message.task?.result,
        ]
          .filter(Boolean)
          .join(" "),
      )
      .join("\n");
  },
});
