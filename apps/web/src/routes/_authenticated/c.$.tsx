import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ListTodo } from "lucide-react";
import * as z from "zod";
import { channelThreads, useBoard } from "@/chat/store";
import { Composer } from "@/components/chat/composer";
import { MessageList } from "@/components/chat/message-list";
import { Orb } from "@/components/chat/orb";
import { TasksPanel } from "@/components/tasks/tasks-panel";
import { ThreadPanel } from "@/components/threads/thread-panel";
import { buttonVariants } from "@/components/ui/button";
import { MessageScrollerProvider } from "@/components/ui/message-scroller";
import { channelsQuery, postsQuery } from "@/queries/board";

export const Route = createFileRoute("/_authenticated/c/$")({
  validateSearch: z.object({
    thread: z.coerce.string().optional(),
    tasks: z.boolean().optional(),
  }),
  beforeLoad: ({ params }) => {
    if (!params._splat)
      throw redirect({ to: "/c/$", params: { _splat: "general" } });
    return { channel: params._splat };
  },
  component: Channel,
});

function Channel() {
  const { channel } = Route.useRouteContext();
  const { thread, tasks } = Route.useSearch();
  const { isSuccess: feedHasCursor } = useQuery(channelsQuery);
  const posts = useInfiniteQuery({
    ...postsQuery(channel),
    enabled: feedHasCursor,
  });
  const board = useBoard();
  const threads = posts.isSuccess ? channelThreads(board, channel) : undefined;
  const pending = board.pending.filter(
    (post) => "channel" in post && post.channel === channel,
  );
  const working = Boolean(
    threads?.some(
      (thread) => thread.message.labels.working || thread.last?.labels.working,
    ),
  );
  const typing = Boolean(
    threads?.some(
      (thread) => thread.message.labels.typing || thread.last?.labels.typing,
    ),
  );

  return (
    <div className="flex h-svh">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative flex h-13 shrink-0 items-center justify-center">
          <Orb animate={working} />
          <Link
            to="."
            search={{ tasks: true }}
            aria-label="Tasks"
            className={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              className: "absolute top-3 right-3",
            })}
          >
            <ListTodo />
          </Link>
        </header>
        <MessageScrollerProvider autoScroll>
          <MessageList
            key={channel}
            to={{ channel }}
            threads={threads}
            pending={pending}
            typing={typing}
            older={posts}
          />
          <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-4">
            <Composer key={channel} to={{ channel }} />
          </div>
        </MessageScrollerProvider>
      </div>
      {thread && <ThreadPanel key={thread} id={thread} />}
      {tasks && <TasksPanel channel={channel} />}
    </div>
  );
}
