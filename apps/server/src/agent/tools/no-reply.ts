import { tool } from "ai";
import * as z from "zod";

export const noReply = tool({
  description:
    'Stay silent this turn, when no answer is needed. Nothing is posted. Call it once, then write "Done." and stop.',
  inputSchema: z.object({ reason: z.string() }),
  execute: async () =>
    'Nothing was posted. Write "Done." and stop. Do not call any tool.',
});
