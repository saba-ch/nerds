import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { createJustBashNetworkSandboxSession } from "@ai-sdk/sandbox-just-bash";
import {
  type HarnessWorkflowState,
  runHarnessAgentStep,
} from "@ai-sdk/workflow-harness";
import { isStepCount } from "ai";
import { env } from "../lib/env";
import { instructions } from "./instructions";
import { noReply } from "./tools/no-reply";
import { postMessage } from "./tools/post-message";

export async function agent(state: HarnessWorkflowState) {
  "use step";
  return runHarnessAgentStep({
    agent: new HarnessAgent({
      harness: createPi({
        auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
      }),
      model: "anthropic/claude-sonnet-5.5",
      instructions,
      tools: { post_message: postMessage, no_reply: noReply },
      toolsContext: { post_message: { channel: state.sessionId } },
      stopWhen: isStepCount(1),
    }),
    state,
    sandboxSession: await createJustBashNetworkSandboxSession(),
  });
}
