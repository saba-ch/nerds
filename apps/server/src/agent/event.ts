import { db } from "../lib/db";
import { agentEvent } from "../lib/db/schema";

export async function createEvent(event: typeof agentEvent.$inferInsert) {
  "use step";
  await db.insert(agentEvent).values(event);
}
