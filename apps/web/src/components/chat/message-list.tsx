import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
} from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { Fragment } from "react";
import { startsNewStretch } from "@/chat/marker";
import { Markdown } from "@/components/chat/markdown";
import { ThreadItem } from "@/components/threads/thread-item";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Marker, MarkerContent } from "@/components/ui/marker";
import {
  Message,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import {
  channelsQuery,
  createPostMutation,
  meQuery,
  postsQuery,
} from "@/queries/board";

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const ownBubble =
  "[&_[data-streamdown=link]]:text-primary-foreground [&_[data-streamdown=table-wrapper]]:text-foreground";

export function MessageList({ channel }: { channel: string }) {
  const { data: me } = useQuery(meQuery);
  const { isSuccess: feedHasCursor } = useQuery(channelsQuery);
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteQuery({ ...postsQuery(channel), enabled: feedHasCursor });
  const createPost = createPostMutation({ channel });
  const { mutate } = useMutation(createPost);
  const sends = useMutationState({
    filters: { mutationKey: createPost.mutationKey },
    select: (mutation) => ({
      status: mutation.state.status,
      post: mutation.state.variables as { id: string; text: string },
    }),
  });

  if (!data || !me) return <div className="flex-1" />;

  const threads = data.pages.toReversed().flatMap((page) => page.threads);
  const landed = new Set(threads.map((thread) => thread.message.thread));
  const unsent = [
    ...new Map(sends.map((send) => [send.post.id, send])).values(),
  ].filter((send) => send.status !== "success" && !landed.has(send.post.id));
  const rows = [
    ...threads.map((thread) => ({
      id: thread.message.thread,
      text: thread.message.text,
      at: thread.message.createdAt,
      own: thread.message.by.actor === me.actor,
      failed: false,
      thread,
    })),
    ...unsent.map(({ status, post }) => ({
      id: post.id,
      text: post.text,
      at: undefined,
      own: true,
      failed: status === "error",
      thread: undefined,
    })),
  ];

  if (rows.length === 0)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>
            What people post in this channel shows up here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-2 px-4 py-4">
            {/* The scroller keeps the reader's place only when the row that was first moves down, so this row leaves while a page loads and the oldest loaded post gets no marker until its predecessor is known. */}
            {hasNextPage && !isFetchingNextPage && (
              <MessageScrollerItem className="flex justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchNextPage()}
                >
                  Load earlier
                </Button>
              </MessageScrollerItem>
            )}
            {rows.map((row, index) => (
              <Fragment key={row.id}>
                {row.at &&
                  (index > 0 || !hasNextPage) &&
                  startsNewStretch(rows[index - 1]?.at, row.at) && (
                    <MessageScrollerItem className="py-2">
                      <Marker variant="separator">
                        <MarkerContent>
                          {dateTime.format(new Date(row.at))}
                        </MarkerContent>
                      </Marker>
                    </MessageScrollerItem>
                  )}
                <MessageScrollerItem messageId={row.id} scrollAnchor={row.own}>
                  {row.thread?.message.task ? (
                    <Message align="start">
                      <MessageContent>
                        <ThreadItem
                          message={row.thread.message}
                          task={row.thread.message.task}
                          replies={row.thread.replies}
                        />
                      </MessageContent>
                    </Message>
                  ) : row.own ? (
                    <Message align="end">
                      <MessageContent>
                        <Bubble align="end">
                          <BubbleContent className={ownBubble}>
                            <Markdown>{row.text}</Markdown>
                          </BubbleContent>
                        </Bubble>
                        {row.failed && (
                          <MessageFooter className="gap-1">
                            Failed to send
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Retry"
                              onClick={() =>
                                mutate({ id: row.id, channel, text: row.text })
                              }
                            >
                              <RotateCw />
                            </Button>
                          </MessageFooter>
                        )}
                      </MessageContent>
                    </Message>
                  ) : (
                    <Message align="start">
                      <MessageContent>
                        <Bubble variant="muted">
                          <BubbleContent>
                            <Markdown>{row.text}</Markdown>
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  )}
                </MessageScrollerItem>
              </Fragment>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
