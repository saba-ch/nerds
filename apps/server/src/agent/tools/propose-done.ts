import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const proposeDone = tool({
  description:
    "Propose your thread's task as done, once the work it asks for is done. The task then waits for a person to mark it done; the note is what they see on it.",
  inputSchema: z.object({
    note: z.string().describe("A sentence or two: what was done."),
  }),
  contextSchema: z.object({
    thread: z.string(),
    claim: z.object({ epoch: z.number(), token: z.string() }),
  }),
  execute: async ({ note }, { context }) => {
    await team
      .as("nerds-agent")
      .tasks.held(context.thread, context.claim)
      .block(note, { kind: "awaiting_approval" });
    return "Proposed. A person marks it done.";
  },
});
