import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import {
  type HarnessWorkflowState,
  runHarnessAgentTimeSlice,
} from "@ai-sdk/workflow-harness";
import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";
import { env } from "../lib/env";
import { threadInstructions } from "./instructions";
import { createLocalNetworkSandboxSession } from "./sandbox";
import { noReply } from "./tools/no-reply";
import { reply } from "./tools/reply";

export async function threadAgent(state: HarnessWorkflowState, thread: string) {
  "use step";
  return runHarnessAgentTimeSlice({
    agent: new HarnessAgent({
      harness: createPi({
        auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
        extensionFactories: [
          (pi) => {
            pi.on("tool_call", (event) => {
              if (event.toolName === "no_reply")
                return { block: true, terminate: true };
            });
          },
        ],
      }),
      model: "anthropic/claude-sonnet-5.5",
      instructions: threadInstructions,
      tools: { reply, no_reply: noReply },
      toolsContext: { reply: { thread } },
      onStepEnd: async ({ content }) => {
        await db
          .insert(agentEvent)
          .values({ sessionId: state.sessionId, content });
      },
    }),
    state,
    sandboxSession: await createLocalNetworkSandboxSession({
      sandboxId: `thread-${thread}`,
    }),
  });
}
