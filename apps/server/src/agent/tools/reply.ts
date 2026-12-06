import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const reply = tool({
  description:
    "Post a message in your thread. The only way people see anything from you.",
  inputSchema: z.object({ text: z.string() }),
  contextSchema: z.object({ thread: z.string() }),
  execute: async ({ text }, { context, toolCallId }) => {
    await team
      .as("nerds-agent")
      .reply(context.thread, { text, id: toolCallId });
    await team.label(context.thread, { unset: ["thread.typing"] });
    return "Posted.";
  },
});
