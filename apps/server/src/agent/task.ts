import { team } from "../lib/board";

export async function claimTask(id: string) {
  "use step";
  const { message } = await team.thread(id, { limit: 1 });
  if (!message.task || message.task.state === "completed") return null;
  await team.as("nerds-agent").tasks.unblock(id);
  const { epoch, token } = await team
    .as("nerds-agent")
    .tasks.claim(id, { lease: 3600 });
  return { epoch, token };
}

export async function blockTask(
  id: string,
  claim: { epoch: number; token: string },
) {
  "use step";
  const { message } = await team.thread(id, { limit: 1 });
  if (message.task?.state !== "claimed") return;
  await team
    .as("nerds-agent")
    .tasks.held(id, claim)
    .block("Waiting for a reply.", { kind: "needs_input" });
}
