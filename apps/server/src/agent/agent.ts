import type { HarnessV1ResumeSessionState } from "@ai-sdk/harness";
import { HarnessAgent } from "@ai-sdk/harness/agent";
import { createPi } from "@ai-sdk/harness-pi";
import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";
import { env } from "../lib/env";
import { instructions } from "./instructions";
import { createNetworkSandboxSession } from "./sandbox";
import { completeTask } from "./tools/complete-task";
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

export async function agent(
  channel: string,
  message: string,
  prompt: string,
  resumeFrom: HarnessV1ResumeSessionState | undefined,
  abortSignal: AbortSignal,
) {
  "use step";
  const sandboxSession = await createNetworkSandboxSession({
    sandboxId: `channel-${channel}`,
  });
  const harnessAgent = new HarnessAgent({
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
      complete_task: completeTask,
      search_sessions: searchSessions,
      list_events: listEvents,
      get_event: getEvent,
    },
    toolsContext: {
      post_message: { channel, message },
      create_task: { channel },
      list_tasks: { channel },
    },
    onStepEnd: async ({ content }) => {
      await db.insert(agentEvent).values({ sessionId: channel, content });
    },
  });
  const session = await harnessAgent.createSession({
    sessionId: channel,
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
