import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const completeTask = tool({
  description:
    "Complete your thread's task, once the work it asks for is done. The result is what the tasks list shows for it.",
  inputSchema: z.object({
    result: z.string().describe("A sentence or two."),
  }),
  contextSchema: z.object({
    thread: z.string(),
    claim: z.object({ epoch: z.number(), token: z.string() }),
  }),
  execute: async ({ result }, { context }) => {
    await team
      .as("nerds-agent")
      .tasks.held(context.thread, context.claim)
      .complete(result);
    return "Completed.";
  },
});
