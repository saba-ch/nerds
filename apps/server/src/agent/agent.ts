import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import {
  type HarnessWorkflowState,
  runHarnessAgentStep,
} from "@ai-sdk/workflow-harness";
import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";
import { env } from "../lib/env";
import { instructions } from "./instructions";
import { createNetworkSandboxSession } from "./sandbox";
import { createTask } from "./tools/create-task";
import { fetchThread } from "./tools/fetch-thread";
import { getEvent } from "./tools/get-event";
import { listEvents } from "./tools/list-events";
import { listTasks } from "./tools/list-tasks";
import { messageThread } from "./tools/message-thread";
import { noReply } from "./tools/no-reply";
import { postMessage } from "./tools/post-message";
import { searchSessions } from "./tools/search-sessions";
import { startThread } from "./tools/start-thread";

export async function agent(state: HarnessWorkflowState, message: string) {
  "use step";
  const sandboxSession = await createNetworkSandboxSession({
    sandboxId: `channel-${state.sessionId}`,
  });
  const next = await runHarnessAgentStep({
    agent: new HarnessAgent({
      harness: createPi({
        auth: { AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY },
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
        search_sessions: searchSessions,
        list_events: listEvents,
        get_event: getEvent,
      },
      toolsContext: {
        post_message: { channel: state.sessionId, message },
        create_task: { channel: state.sessionId },
        list_tasks: { channel: state.sessionId },
      },
      onStepEnd: async ({ content }) => {
        await db
          .insert(agentEvent)
          .values({ sessionId: state.sessionId, content });
      },
    }),
    state,
    sandboxSession,
  });
  if (next.status === "ready_for_next_step") return next;
  await sandboxSession.stop();
  return next;
}
