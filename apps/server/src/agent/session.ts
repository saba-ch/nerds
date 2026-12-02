import type { HarnessV1ResumeSessionState } from "@ai-sdk/harness";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { agentSession } from "../lib/db/schema";

export async function getSession(id: string) {
  "use step";
  const [session] = await db
    .select()
    .from(agentSession)
    .where(eq(agentSession.id, id));
  return session?.resumeFrom;
}

export async function upsertSession(
  id: string,
  resumeFrom: HarnessV1ResumeSessionState,
) {
  "use step";
  await db
    .insert(agentSession)
    .values({ id, resumeFrom })
    .onConflictDoUpdate({ target: agentSession.id, set: { resumeFrom } });
}
