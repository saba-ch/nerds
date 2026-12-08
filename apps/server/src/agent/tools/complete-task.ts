import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const completeTask = tool({
  description:
    "Mark a task done. Its result is the note its thread's agent proposed it with.",
  inputSchema: z.object({ task_id: z.string() }),
  execute: async ({ task_id }) => {
    const { message } = await team.thread(task_id, { limit: 1 });
    await team.as("nerds-agent").tasks.unblock(task_id);
    const claim = await team.as("nerds-agent").tasks.claim(task_id);
    await claim.complete(
      message.task?.blocked?.kind === "awaiting_approval"
        ? message.task.blocked.reason
        : undefined,
    );
    return "Completed.";
  },
});
