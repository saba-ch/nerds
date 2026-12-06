import type { HarnessV1ResumeSessionState } from "@ai-sdk/harness";
import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";
import { env } from "../lib/env";
import { threadInstructions } from "./instructions";
import { createNetworkSandboxSession } from "./sandbox";
import { completeTask } from "./tools/complete-task";
import { noReply } from "./tools/no-reply";
import { reply } from "./tools/reply";

export async function threadAgent(
  thread: string,
  prompt: string,
  claim: { epoch: number; token: string } | null,
  resumeFrom: HarnessV1ResumeSessionState | undefined,
  abortSignal: AbortSignal,
) {
  "use step";
  const sandboxSession = await createNetworkSandboxSession({
    sandboxId: `thread-${thread}`,
  });
  const harnessAgent = new HarnessAgent({
    harness: createPi({
      auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
    }),
    model: "anthropic/claude-sonnet-5.5",
    instructions: threadInstructions,
    tools: {
      reply,
      no_reply: noReply,
      ...(claim && { complete_task: completeTask }),
    },
    toolsContext: {
      reply: { thread },
      ...(claim && { complete_task: { thread, claim } }),
    },
    onStepEnd: async ({ content }) => {
      await db
        .insert(agentEvent)
        .values({ sessionId: `thread:${thread}`, content });
    },
  });
  const session = await harnessAgent.createSession({
    sessionId: `thread:${thread}`,
    resumeFrom,
    sandboxSession,
  });
  const result = await harnessAgent.stream({ session, prompt, abortSignal });
  const errors = [];
  for await (const part of result.stream) {
    if (part.type === "error") errors.push(part.error);
  }
  const resumeState = await session.detach();
  await sandboxSession.stop();
  return { resumeState, failed: errors.length > 0 };
}
