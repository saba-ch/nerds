import {
  createHarnessWorkflowState,
  finalizeHarnessWorkflow,
} from "@ai-sdk/workflow-harness";
import { createHook } from "workflow";
import { agent } from "../agent/agent";
import { getSession, upsertSession } from "../agent/session";

export async function channel(name: string) {
  "use workflow";
  const posts = createHook<{ author: string; text: string }>({
    token: `channel:${name}`,
  });
  for await (const post of posts) {
    const resumeFrom = await getSession(name);
    let state = createHarnessWorkflowState({
      sessionId: name,
      prompt: `${post.author}: ${post.text}`,
      resumeFrom,
    });
    do {
      state = await agent(state);
    } while (state.status === "ready_for_next_step");
    if (state.resumeFrom) await upsertSession(name, state.resumeFrom);
    finalizeHarnessWorkflow(state);
  }
}
