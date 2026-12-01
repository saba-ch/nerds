import { createWorld } from "@workflow/world-postgres";
import { setWorld } from "workflow/runtime";
import { env } from "./env";

// @ts-expect-error `workflow build` writes this file without types.
export { POST as flow } from "../.well-known/workflow/v1/flow.mjs";

export const world = createWorld({
  connectionString: env.DATABASE_URL,
  jobLockStaleSeconds: env.WORKFLOW_POSTGRES_JOB_LOCK_STALE_SECONDS,
  applicationManagedShutdown: true,
});

setWorld(world);
