import { team } from "../lib/board";

export async function label(
  id: string,
  change: { set?: Record<string, string>; unset?: string[] },
) {
  "use step";
  await team.label(id, change);
}
