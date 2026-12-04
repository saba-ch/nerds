import { useMutation, useMutationState, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { MessageView, ThreadSummaryView } from "@vercel/board";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import type { PostTo } from "@/api/board";
import { startsNewStretch } from "@/chat/marker";
import { Markdown } from "@/components/chat/markdown";
import { ThreadItem } from "@/components/threads/thread-item";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button, buttonVariants } from "@/components/ui/button";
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
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { createPostMutation, meQuery } from "@/queries/board";

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const ownBubble =
  "[&_[data-streamdown=link]]:text-primary-foreground [&_[data-streamdown=table-wrapper]]:text-foreground";

function ChatBubble({
  own,
  text,
  children,
}: {
  own: boolean;
  text: string;
  children?: ReactNode;
}) {
  const align = own ? "end" : "start";
  return (
    <Message align={align}>
      <MessageContent>
        <Bubble align={align} variant={own ? "default" : "muted"}>
          <BubbleContent className={own ? ownBubble : ""}>
            <Markdown>{text}</Markdown>
          </BubbleContent>
        </Bubble>
        {children}
      </MessageContent>
    </Message>
  );
}

export function MessageList({
  to,
  threads,
  older,
}: {
  to: PostTo;
  threads: ThreadSummaryView[] | undefined;
  older?: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => unknown;
  };
}) {
  const { data: me } = useQuery(meQuery);
  const createPost = createPostMutation(to);
  const { mutate } = useMutation(createPost);
  const sends = useMutationState({
    filters: { mutationKey: createPost.mutationKey },
    select: (mutation) => ({
      status: mutation.state.status,
      post: mutation.state.variables as { id: string; text: string },
      message: (mutation.state.data as { message: MessageView } | undefined)
        ?.message.id,
    }),
  });

  if (!threads || !me) return <div className="flex-1" />;

  const landed = new Set(threads.map((thread) => thread.message.thread));
  const unsent = [
    ...new Map(sends.map((send) => [send.post.id, send])).values(),
  ].filter((send) => send.status !== "success" && !landed.has(send.post.id));
  const sent = new Map(sends.map((send) => [send.message, send.post.id]));

  if (threads.length === 0 && unsent.length === 0)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>
            {"re" in to
              ? "Replies in this thread show up here."
              : "What people post in this channel shows up here."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  return (
    <MessageScroller className="flex-1">
      <MessageScrollerViewport>
        <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-2 px-4 py-4">
          {/* The scroller keeps the reader's place only when the row that was first moves down, so this row leaves while a page loads and the oldest loaded post gets no marker until its predecessor is known. */}
          {older?.hasNextPage && !older.isFetchingNextPage && (
            <MessageScrollerItem className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => older.fetchNextPage()}
              >
                Load earlier
              </Button>
            </MessageScrollerItem>
          )}
          {threads.flatMap(({ message, replies }, index) => {
            const id = message.re
              ? (sent.get(message.id) ?? message.id)
              : message.thread;
            return [
              (index > 0 || !older?.hasNextPage) &&
                startsNewStretch(
                  threads[index - 1]?.message.createdAt,
                  message.createdAt,
                ) && (
                  <MessageScrollerItem key={`${id}-marker`} className="py-2">
                    <Marker variant="separator">
                      <MarkerContent>
                        {dateTime.format(new Date(message.createdAt))}
                      </MarkerContent>
                    </Marker>
                  </MessageScrollerItem>
                ),
              <MessageScrollerItem key={id} messageId={id}>
                {message.task ? (
                  <Message align="start">
                    <MessageContent>
                      <ThreadItem
                        message={message}
                        task={message.task}
                        replies={replies}
                      />
                    </MessageContent>
                  </Message>
                ) : (
                  <ChatBubble
                    own={message.by.actor === me.actor}
                    text={message.text}
                  >
                    {replies > 0 && (
                      <MessageFooter>
                        <Link
                          to="."
                          search={{ thread: message.id }}
                          className={buttonVariants({
                            variant: "link",
                            size: "xs",
                            className: "px-0",
                          })}
                        >
                          {replies} {replies === 1 ? "reply" : "replies"}
                        </Link>
                      </MessageFooter>
                    )}
                  </ChatBubble>
                )}
              </MessageScrollerItem>,
            ];
          })}
          {unsent.map(({ status, post }) => (
            <MessageScrollerItem key={post.id} messageId={post.id}>
              <ChatBubble own text={post.text}>
                {status === "error" && (
                  <MessageFooter className="gap-1">
                    Failed to send
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Retry"
                      onClick={() => mutate({ ...post, ...to })}
                    >
                      <RotateCw />
                    </Button>
                  </MessageFooter>
                )}
              </ChatBubble>
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton />
    </MessageScroller>
  );
}
