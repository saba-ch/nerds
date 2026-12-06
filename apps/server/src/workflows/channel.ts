import {
  createHarnessWorkflowState,
  finalizeHarnessWorkflow,
} from "@ai-sdk/workflow-harness";
import { createHook } from "workflow";
import { agent } from "../agent/agent";
import { createEvent } from "../agent/event";
import { label } from "../agent/label";
import { getSession, upsertSession } from "../agent/session";

export async function channel(name: string) {
  "use workflow";
  const posts = createHook<{ id: string; author: string; text: string }>({
    token: `channel:${name}`,
  });
  for await (const post of posts) {
    await label(post.id, { set: { working: "true", typing: "true" } });
    try {
      const prompt = `[${post.id}] ${post.author}: ${post.text}`;
      await createEvent({
        sessionId: name,
        content: [{ type: "text", text: prompt }],
      });
      const resumeFrom = await getSession(name);
      let state = createHarnessWorkflowState({
        sessionId: name,
        prompt,
        resumeFrom,
      });
      do {
        state = await agent(state, post.id);
      } while (state.status === "ready_for_next_step");
      if (state.resumeFrom) await upsertSession(name, state.resumeFrom);
      finalizeHarnessWorkflow(state);
    } finally {
      await label(post.id, { unset: ["working", "typing"] });
    }
  }
}
