import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { createJustBashNetworkSandboxSession } from "@ai-sdk/sandbox-just-bash";
import {
  type HarnessWorkflowState,
  runHarnessAgentTimeSlice,
} from "@ai-sdk/workflow-harness";
import { env } from "../lib/env";
import { instructions } from "./instructions";
import { noReply } from "./tools/no-reply";
import { postMessage } from "./tools/post-message";

export async function agent(state: HarnessWorkflowState) {
  "use step";
  return runHarnessAgentTimeSlice({
    agent: new HarnessAgent({
      harness: createPi({
        auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
        extensionFactories: [
          (pi) => {
            pi.on("tool_call", (event) => {
              if (event.toolName === "no_reply")
                return {
                  block: true,
                  reason: "No reply posted.",
                  terminate: true,
                };
            });
          },
        ],
      }),
      model: "anthropic/claude-sonnet-5.5",
      instructions,
      tools: { post_message: postMessage, no_reply: noReply },
      toolsContext: { post_message: { channel: state.sessionId } },
    }),
    state,
    sandboxSession: await createJustBashNetworkSandboxSession(),
    timeSliceSeconds: 120,
  });
}
