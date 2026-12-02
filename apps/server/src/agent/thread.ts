import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { createJustBashNetworkSandboxSession } from "@ai-sdk/sandbox-just-bash";
import {
  type HarnessWorkflowState,
  runHarnessAgentTimeSlice,
} from "@ai-sdk/workflow-harness";
import { env } from "../lib/env";
import { threadInstructions } from "./instructions";
import { reply } from "./tools/reply";

export async function threadAgent(state: HarnessWorkflowState, thread: string) {
  "use step";
  return runHarnessAgentTimeSlice({
    agent: new HarnessAgent({
      harness: createPi({
        auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
      }),
      model: "anthropic/claude-sonnet-5.5",
      instructions: threadInstructions,
      tools: { reply },
      toolsContext: { reply: { thread } },
    }),
    state,
    sandboxSession: await createJustBashNetworkSandboxSession(),
    timeSliceSeconds: 120,
  });
}
