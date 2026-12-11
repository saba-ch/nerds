import { tool } from "ai";
import * as z from "zod";

export const noReply = tool({
  description:
    "Stay silent this turn, when no answer is needed. Nothing is posted and your turn ends.",
  inputSchema: z.object({ reason: z.string() }),
  execute: async () => "Nothing was posted.",
});
