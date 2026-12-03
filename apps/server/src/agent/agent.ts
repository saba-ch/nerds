import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { createJustBashNetworkSandboxSession } from "@ai-sdk/sandbox-just-bash";
import {
  type HarnessWorkflowState,
  runHarnessAgentTimeSlice,
} from "@ai-sdk/workflow-harness";
import { env } from "../lib/env";
import { instructions } from "./instructions";
import { createTask } from "./tools/create-task";
import { fetchThread } from "./tools/fetch-thread";
import { listTasks } from "./tools/list-tasks";
import { messageThread } from "./tools/message-thread";
import { noReply } from "./tools/no-reply";
import { postMessage } from "./tools/post-message";
import { startThread } from "./tools/start-thread";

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
                return { block: true, terminate: true };
            });
          },
        ],
      }),
      model: "anthropic/claude-sonnet-5.5",
      instructions,
      tools: {
        post_message: postMessage,
        no_reply: noReply,
        start_thread: startThread,
        message_thread: messageThread,
        fetch_thread: fetchThread,
        create_task: createTask,
        list_tasks: listTasks,
      },
      toolsContext: {
        post_message: { channel: state.sessionId },
        start_thread: { channel: state.sessionId },
        create_task: { channel: state.sessionId },
        list_tasks: { channel: state.sessionId },
      },
    }),
    state,
    sandboxSession: await createJustBashNetworkSandboxSession(),
    timeSliceSeconds: 120,
  });
}
