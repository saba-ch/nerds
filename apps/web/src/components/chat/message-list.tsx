import { useMutation, useMutationState, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ThreadSummaryView } from "@vercel/board";
import { RotateCw } from "lucide-react";
import type { PostTo } from "@/api/board";
import { Markdown } from "@/components/chat/markdown";
import { TypingDots } from "@/components/chat/typing-dots";
import { ThreadItem } from "@/components/threads/thread-item";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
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

const ownBubble =
  "[&_[data-streamdown=link]]:text-primary-foreground [&_[data-streamdown=table-wrapper]]:text-foreground";

export function MessageList({
  to,
  threads,
  working,
  older,
}: {
  to: PostTo;
  threads: ThreadSummaryView[] | undefined;
  working: boolean;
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
    }),
  });

  if (!threads || !me) return <div className="flex-1" />;

  const landed = new Set(threads.map((thread) => thread.message.thread));
  const unsent = [
    ...new Map(sends.map((send) => [send.post.id, send])).values(),
  ].filter((send) => send.status !== "success" && !landed.has(send.post.id));

  if (threads.length === 0 && unsent.length === 0 && !working)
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
          {/* The scroller keeps the reader's place only when the row that was first moves down, so this row leaves while a page loads. */}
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
          {threads.map(({ message, replies }) => {
            const own = message.by.actor === me.actor;
            const align = own ? "end" : "start";
            return (
              <MessageScrollerItem key={message.id} messageId={message.id}>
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
                  <Message align={align}>
                    <MessageContent>
                      <Bubble align={align} variant={own ? "default" : "muted"}>
                        <BubbleContent className={own ? ownBubble : ""}>
                          <Markdown>{message.text}</Markdown>
                        </BubbleContent>
                      </Bubble>
                      {(replies > 0 || message.labels["thread.working"]) && (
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
                            {message.labels["thread.working"] && <TypingDots />}
                          </Link>
                        </MessageFooter>
                      )}
                    </MessageContent>
                  </Message>
                )}
              </MessageScrollerItem>
            );
          })}
          {unsent.map(({ status, post }) => (
            <MessageScrollerItem key={post.id} messageId={post.id}>
              <Message align="end">
                <MessageContent>
                  <Bubble align="end" variant="default">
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
                        onClick={() => mutate({ ...post, ...to })}
                      >
                        <RotateCw />
                      </Button>
                    </MessageFooter>
                  )}
                </MessageContent>
              </Message>
            </MessageScrollerItem>
          ))}
          {working && (
            <MessageScrollerItem>
              <Message align="start">
                <MessageContent>
                  <Bubble variant="muted">
                    <BubbleContent>
                      <TypingDots />
                    </BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            </MessageScrollerItem>
          )}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton />
    </MessageScroller>
  );
}
