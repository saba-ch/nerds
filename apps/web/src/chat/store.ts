import type { MessageView, ThreadSummaryView } from "@vercel/board";
import { create } from "zustand";
import type { PostTo } from "@/api/board";

type Post = PostTo & { id: string; text: string };

export type Pending = Post & { failed: boolean };

export type Board = {
  messages: Record<string, MessageView>;
  threads: Record<string, ThreadSummaryView>;
  pending: Pending[];
};

export const useBoard = create<Board>()(() => ({
  messages: {},
  threads: {},
  pending: [],
}));

export const addMessages = (board: Board, views: MessageView[]): Board => {
  const messages = { ...board.messages };
  for (const view of views) {
    const held = messages[view.id];
    if (!held || view.version >= held.version) messages[view.id] = view;
  }
  return { ...board, messages };
};

export const addThreads = (
  board: Board,
  listed: ThreadSummaryView[],
): Board => {
  const threads = { ...board.threads };
  const views: MessageView[] = [];
  for (const thread of listed) {
    threads[thread.message.id] = thread;
    views.push(thread.message);
    if (thread.last) views.push(thread.last);
  }
  const { messages } = addMessages(board, views);
  return { ...board, messages, threads };
};

export const addPending = (board: Board, post: Post): Board => {
  const others = board.pending.filter((pending) => pending.id !== post.id);
  const sending = { ...post, failed: false };
  return { ...board, pending: [...others, sending] };
};

export const failPending = (board: Board, id: string): Board => {
  const pending = board.pending.map((post) => {
    if (post.id !== id) return post;
    return { ...post, failed: true };
  });
  return { ...board, pending };
};

export const dropPending = (board: Board, id: string): Board => {
  const pending = board.pending.filter((post) => post.id !== id);
  return { ...board, pending };
};

export const addPost = (board: Board, message: MessageView): Board => {
  if (message.re) return addMessages(board, [message]);
  if (board.threads[message.id]) return addMessages(board, [message]);
  return addThreads(board, [{ message, replies: 0, last: null }]);
};

export const threadReplies = (board: Board, id: string): MessageView[] => {
  const replies = Object.values(board.messages).filter(
    (message) => message.re === id,
  );
  return replies.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt));
};

export const channelThreads = (
  board: Board,
  channel: string,
): ThreadSummaryView[] => {
  const threads: ThreadSummaryView[] = [];
  for (const listed of Object.values(board.threads)) {
    if (listed.message.channel !== channel) continue;
    const replies = threadReplies(board, listed.message.id);
    const sinceListed = replies.filter(
      (reply) => !listed.last || reply.createdAt > listed.last.createdAt,
    );
    threads.push({
      message: board.messages[listed.message.id] ?? listed.message,
      replies: listed.replies + sinceListed.length,
      last: replies.at(-1) ?? null,
    });
  }
  return threads.toSorted((a, b) =>
    a.message.createdAt.localeCompare(b.message.createdAt),
  );
};
