import {
  createHarnessWorkflowState,
  finalizeHarnessWorkflow,
} from "@ai-sdk/workflow-harness";
import { createHook } from "workflow";
import { agent } from "../agent/agent";
import { logger } from "../lib/logger";

const maxAgentSteps = 5;

async function logTurnCut(channel: string) {
  "use step";
  logger.warn({ channel, maxAgentSteps }, "turn cut at the step limit");
}

export async function channel(name: string) {
  "use workflow";
  const posts = createHook<{ author: string; text: string }>({
    token: `channel:${name}`,
  });
  for await (const post of posts) {
    let state = createHarnessWorkflowState({
      sessionId: name,
      prompt: `${post.author}: ${post.text}`,
    });
    let steps = 0;
    do {
      state = await agent(state);
      steps += 1;
    } while (state.status === "ready_for_next_step" && steps < maxAgentSteps);
    if (state.status === "ready_for_next_step") await logTurnCut(name);
    finalizeHarnessWorkflow(state);
  }
}
