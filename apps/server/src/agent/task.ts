import { createHmac } from "node:crypto";
import { team } from "../lib/board";
import { env } from "../lib/env";

export async function claimTask(id: string) {
  "use step";
  const { message } = await team.thread(id, { limit: 1 });
  if (!message.task || message.task.state === "completed") return null;
  await team.as("nerds-agent").tasks.unblock(id);
  const token = createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`thread:${id}`)
    .digest("base64url");
  const { epoch } = await team
    .as("nerds-agent")
    .tasks.claim(id, { lease: 3600, token });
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
