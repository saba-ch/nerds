import type { HarnessV1ResumeSessionState } from "@ai-sdk/harness";
import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";
import { env } from "../lib/env";
import { threadInstructions, threadNotPosted } from "./instructions";
import { createNetworkSandboxSession } from "./sandbox";
import { noReply } from "./tools/no-reply";
import { proposeDone } from "./tools/propose-done";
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
      ...(claim && { propose_done: proposeDone }),
    },
    toolsContext: {
      reply: { thread },
      ...(claim && { propose_done: { thread, claim } }),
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
  const silent = new AbortController();
  const errors = [];
  const ended = [];
  for (const text of [prompt, threadNotPosted, threadNotPosted]) {
    if (ended.length > 0 || errors.length > 0 || abortSignal.aborted) break;
    if (text === threadNotPosted)
      await db.insert(agentEvent).values({
        sessionId: `thread:${thread}`,
        content: [{ type: "text", text }],
      });
    const result = await harnessAgent.stream({
      session,
      prompt: text,
      abortSignal: AbortSignal.any([abortSignal, silent.signal]),
    });
    for await (const part of result.stream) {
      if (part.type === "error") errors.push(part.error);
      if (
        part.type === "tool-result" &&
        (part.toolName === "reply" || part.toolName === "no_reply")
      )
        ended.push(part.toolName);
      if (part.type === "tool-result" && part.toolName === "no_reply")
        silent.abort();
    }
  }
  const resumeState = await session.detach();
  await sandboxSession.stop();
  return { resumeState, failed: errors.length > 0 };
}
