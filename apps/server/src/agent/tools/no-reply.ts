import { tool } from "ai";
import * as z from "zod";

export const noReply = tool({
  description: "End the turn without posting, when no answer is needed.",
  inputSchema: z.object({ reason: z.string() }),
  execute: async () => "No reply posted.",
});
