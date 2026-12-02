import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import * as z from "zod";
import { Composer } from "@/components/chat/composer";
import { MessageList } from "@/components/chat/message-list";
import { Orb } from "@/components/chat/orb";
import { ThreadPanel } from "@/components/threads/thread-panel";
import { channelsQuery, postsQuery } from "@/queries/board";

export const Route = createFileRoute("/_authenticated/c/$")({
  validateSearch: z.object({ task: z.coerce.string().optional() }),
  component: Channel,
});

function Channel() {
  const { _splat: channel } = Route.useParams();
  if (!channel) return <Navigate to="/c/$" params={{ _splat: "general" }} />;

  return <ChannelPage key={channel} channel={channel} />;
}

function ChannelPage({ channel }: { channel: string }) {
  const { task } = Route.useSearch();
  const { isSuccess: feedHasCursor } = useQuery(channelsQuery);
  const posts = useInfiniteQuery({
    ...postsQuery(channel),
    enabled: feedHasCursor,
  });

  return (
    <div className="flex h-svh">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-13 shrink-0 items-center justify-center">
          <Orb />
        </header>
        <MessageList
          to={{ channel }}
          threads={posts.data?.pages
            .flatMap((page) => page.threads)
            .toSorted(
              (a, b) =>
                Date.parse(a.message.createdAt) -
                Date.parse(b.message.createdAt),
            )}
          older={posts}
        />
        <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-4">
          <Composer to={{ channel }} />
        </div>
      </div>
      {task && <ThreadPanel key={task} id={task} />}
    </div>
  );
}
