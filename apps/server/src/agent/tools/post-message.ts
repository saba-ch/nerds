import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const postMessage = tool({
  description:
    "Post a message in the channel. The only way people see anything from you.",
  inputSchema: z.object({ text: z.string() }),
  contextSchema: z.object({ channel: z.string(), message: z.string() }),
  execute: async ({ text }, { context, toolCallId }) => {
    await team
      .as("nerds-agent")
      .post(context.channel, { text, id: toolCallId });
    await team.label(context.message, { unset: ["typing"] });
    return "Posted.";
  },
});
