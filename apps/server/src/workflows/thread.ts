import { createHook } from "workflow";
import { resumeHook } from "workflow/api";
import { createEvent } from "../agent/event";
import { label } from "../agent/label";
import { getSession, upsertSession } from "../agent/session";
import { blockTask, claimTask } from "../agent/task";
import { threadAgent } from "../agent/thread";

async function resumeChannel(
  channel: string,
  post: { id: string; author: string; text: string },
) {
  "use step";
  await resumeHook(`channel:${channel}`, post);
}

export async function thread(
  id: string,
  channel: string,
  title: string,
  prompt: string,
) {
  "use workflow";
  const prompts = createHook<string>({ token: `thread:${id}` });
  while (true) {
    await label(id, {
      set: { "thread.working": "true", "thread.typing": "true" },
    });
    try {
      const claim = await claimTask(id);
      await createEvent({
        sessionId: `thread:${id}`,
        content: [{ type: "text", text: prompt }],
      });
      const resumeFrom = await getSession(`thread:${id}`);
      using stop = createHook({ token: `stop:thread:${id}` });
      const controller = new AbortController();
      const stopped = stop.then(() => true);
      const turn = threadAgent(
        id,
        prompt,
        claim,
        resumeFrom,
        controller.signal,
      );
      const abort = await Promise.race([turn.then(() => false), stopped]);
      if (abort) controller.abort();
      const { resumeState, failed } = await turn;
      await upsertSession(`thread:${id}`, resumeState);
      if (claim) await blockTask(id, claim);
      if (failed) throw new Error("turn failed");
    } catch {
      await resumeChannel(channel, {
        id,
        author: `thread "${title}" (${id})`,
        text: "turn failed",
      });
    } finally {
      await label(id, { unset: ["thread.working", "thread.typing"] });
    }
    prompt = await prompts;
  }
}
