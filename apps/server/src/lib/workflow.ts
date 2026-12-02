import { createWorld } from "@workflow/world-postgres";
import { setWorld } from "workflow/runtime";
import { env } from "./env";

// @ts-expect-error The workflow build writes this file without types.
export { POST as flow } from "../../.workflow/flow.mjs";

export const world = createWorld({
  connectionString: env.DATABASE_URL,
  jobLockStaleSeconds: env.WORKFLOW_POSTGRES_JOB_LOCK_STALE_SECONDS,
  applicationManagedShutdown: true,
});

setWorld(world);
