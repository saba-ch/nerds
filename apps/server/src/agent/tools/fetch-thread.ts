import { tool } from "ai";
import * as z from "zod";
import { team } from "../../lib/board";

export const fetchThread = tool({
  description: "Read what was posted in a thread.",
  inputSchema: z.object({ thread_id: z.string() }),
  execute: async ({ thread_id }) => {
    const { message, replies } = await team.thread(thread_id);
    return [message, ...replies]
      .map((m) => `[${m.id}] ${m.author?.handle}, ${m.createdAt}: ${m.text}`)
      .join("\n");
  },
});
