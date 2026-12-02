import {
  createHarnessWorkflowState,
  finalizeHarnessWorkflow,
} from "@ai-sdk/workflow-harness";
import { createHook } from "workflow";
import { getSession, upsertSession } from "../agent/session";
import { blockTask, claimTask } from "../agent/task";
import { threadAgent } from "../agent/thread";

export async function thread(id: string, brief: string) {
  "use workflow";
  const posts = createHook<{ id: string; author: string; text: string }>({
    token: `thread:${id}`,
  });
  let prompt = brief;
  while (true) {
    const claim = await claimTask(id);
    const resumeFrom = await getSession(`thread:${id}`);
    let state = createHarnessWorkflowState({
      sessionId: `thread:${id}`,
      prompt,
      resumeFrom,
    });
    do {
      state = await threadAgent(state, id);
    } while (state.status === "ready_for_next_step");
    if (state.resumeFrom) await upsertSession(`thread:${id}`, state.resumeFrom);
    await blockTask(id, claim);
    finalizeHarnessWorkflow(state);
    const post = await posts;
    prompt = `[${post.id}] ${post.author}: ${post.text}`;
  }
}
