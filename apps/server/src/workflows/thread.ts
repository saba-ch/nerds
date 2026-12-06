import {
  createHarnessWorkflowState,
  finalizeHarnessWorkflow,
} from "@ai-sdk/workflow-harness";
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
      let state = createHarnessWorkflowState({
        sessionId: `thread:${id}`,
        prompt,
        resumeFrom,
      });
      do {
        state = await threadAgent(state, id);
      } while (state.status === "ready_for_next_step");
      if (state.resumeFrom)
        await upsertSession(`thread:${id}`, state.resumeFrom);
      if (claim) await blockTask(id, claim);
      finalizeHarnessWorkflow(state);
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
