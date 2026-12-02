import type { HarnessV1ResumeSessionState } from "@ai-sdk/harness";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { agentSession } from "../lib/db/schema";

export async function getSession(channel: string) {
  "use step";
  const [session] = await db
    .select()
    .from(agentSession)
    .where(eq(agentSession.channel, channel));
  return session?.resumeFrom;
}

export async function upsertSession(
  channel: string,
  resumeFrom: HarnessV1ResumeSessionState,
) {
  "use step";
  await db
    .insert(agentSession)
    .values({ channel, resumeFrom })
    .onConflictDoUpdate({ target: agentSession.channel, set: { resumeFrom } });
}
