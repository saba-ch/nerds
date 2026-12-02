import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const createTask = tool({
  description: "Add a task to the list without starting work on it.",
  inputSchema: z.object({ title: z.string() }),
  contextSchema: z.object({ channel: z.string() }),
  execute: async ({ title }, { context, toolCallId }) => {
    const { task } = await team
      .as("nerds-agent")
      .tasks.create(context.channel, { text: title, id: toolCallId });
    return `Added task ${task.id}.`;
  },
});
