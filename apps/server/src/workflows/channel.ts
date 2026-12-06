import { createHook } from "workflow";
import { agent } from "../agent/agent";
import { createEvent } from "../agent/event";
import { label } from "../agent/label";
import { getSession, upsertSession } from "../agent/session";

export async function channel(name: string) {
  "use workflow";
  const posts = createHook<{ id: string; author: string; text: string }>({
    token: `channel:${name}`,
  });
  for await (const post of posts) {
    await label(post.id, { set: { working: "true", typing: "true" } });
    try {
      const prompt = `[${post.id}] ${post.author}: ${post.text}`;
      await createEvent({
        sessionId: name,
        content: [{ type: "text", text: prompt }],
      });
      const resumeFrom = await getSession(name);
      using stop = createHook({ token: `stop:${name}` });
      const controller = new AbortController();
      const stopped = stop.then(() => true);
      const turn = agent(name, post.id, prompt, resumeFrom, controller.signal);
      const abort = await Promise.race([turn.then(() => false), stopped]);
      if (abort) controller.abort();
      const { resumeState, failed } = await turn;
      await upsertSession(name, resumeState);
      if (failed) throw new Error("turn failed");
    } finally {
      await label(post.id, { unset: ["working", "typing"] });
    }
  }
}
