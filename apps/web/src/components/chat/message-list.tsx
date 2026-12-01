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
import { createPostMutation, meQuery, postsQuery } from "@/queries/board";

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const ownBubble =
  "[&_[data-streamdown=link]]:text-primary-foreground [&_[data-streamdown=table-wrapper]]:text-foreground";

export function MessageList({ channel }: { channel: string }) {
  const { data: me } = useQuery(meQuery);
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteQuery(postsQuery(channel));
  const createPost = createPostMutation(channel);
  const { mutate } = useMutation(createPost);
  const sends = useMutationState({
    filters: { mutationKey: createPost.mutationKey },
    select: (mutation) => ({
      status: mutation.state.status,
      post: mutation.state.variables as { id: string; text: string },
    }),
  });

  if (!data || !me) return <div className="flex-1" />;

  const posts = data.pages
    .toReversed()
    .flatMap((page) => page.threads.map((thread) => thread.message));
  const landed = new Set(posts.map((post) => post.thread));
  const unsent = [
    ...new Map(sends.map((send) => [send.post.id, send])).values(),
  ].filter((send) => !landed.has(send.post.id));

  if (posts.length === 0 && unsent.length === 0)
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
            {posts.map((post, index) => (
              <Fragment key={post.thread}>
                {(index > 0 || !hasNextPage) &&
                  startsNewStretch(
                    posts[index - 1]?.createdAt,
                    post.createdAt,
                  ) && (
                    <MessageScrollerItem className="py-2">
                      <Marker variant="separator">
                        <MarkerContent>
                          {dateTime.format(new Date(post.createdAt))}
                        </MarkerContent>
                      </Marker>
                    </MessageScrollerItem>
                  )}
                <MessageScrollerItem messageId={post.thread}>
                  {post.by.actor === me.actor ? (
                    <Message align="end">
                      <MessageContent>
                        <Bubble align="end">
                          <BubbleContent className={ownBubble}>
                            <Markdown>{post.text}</Markdown>
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  ) : (
                    <Message align="start">
                      <MessageContent>
                        <Bubble variant="muted">
                          <BubbleContent>
                            <Markdown>{post.text}</Markdown>
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  )}
                </MessageScrollerItem>
              </Fragment>
            ))}
            {unsent.map(({ status, post }) => (
              <MessageScrollerItem key={post.id} messageId={post.id}>
                <Message align="end">
                  <MessageContent>
                    <Bubble align="end">
                      <BubbleContent className={ownBubble}>
                        <Markdown>{post.text}</Markdown>
                      </BubbleContent>
                    </Bubble>
                    {status === "error" && (
                      <MessageFooter className="gap-1">
                        Failed to send
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Retry"
                          onClick={() => mutate({ ...post, channel })}
                        >
                          <RotateCw />
                        </Button>
                      </MessageFooter>
                    )}
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
