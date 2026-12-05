import {
  envelope,
  type ResolvedTarget,
  type SyncContext,
  type SyncFn,
  SyncProvider,
} from "@vercel/board/sync";
import { logger } from "./logger";

export class WebProvider extends SyncProvider {
  constructor(sync: SyncFn) {
    super({ platform: "web", canStartThreads: true }, sync);
  }

  override async receive() {
    return new Response(null, { status: 404 });
  }

  override async resolveChannel(name: string) {
    return name;
  }

  override async resolveTarget(target: string): Promise<ResolvedTarget> {
    return {
      target,
      channel: target.slice(0, target.lastIndexOf(":")),
      kind: "thread",
    };
  }

  override async post(): Promise<never> {
    throw new Error("web keeps no copies of messages");
  }

  override event(context: SyncContext) {
    return envelope(
      this.platform,
      context.key,
      context.event,
      context.raw,
      context.id,
    );
  }

  override async startTyping(
    thread: string,
    _latest: string | null,
    status?: string,
  ) {
    const colon = thread.lastIndexOf(":");
    logger.debug(
      {
        channel: thread.slice(0, colon),
        thread: thread.slice(colon + 1),
        status,
      },
      "typing",
    );
  }
}
