import type {
  ChannelsPage,
  ChannelView,
  Me,
  MessageView,
  TaskClaim,
  TasksPage,
  ThreadsPage,
  ThreadView,
} from "@vercel/board";
import ky from "ky";

export const boardUrl = `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/api/board/`;

const board = ky.create({
  baseUrl: boardUrl,
  credentials: "include",
  retry: 0,
});

export const getMe = () => board.get("me").json<Me>();

export const listChannels = () =>
  board.get("channels", { searchParams: { limit: 500 } }).json<ChannelsPage>();

export const createChannel = (path: string) =>
  board
    .post("channels", { json: { path } })
    .json<{ channel: ChannelView; created: boolean }>();

export const listPosts = (
  channel: string,
  before: string | undefined,
  signal: AbortSignal,
) =>
  board
    .get("threads", { searchParams: { channel, limit: 50, before }, signal })
    .json<ThreadsPage>();

export const getThread = (id: string, signal: AbortSignal) =>
  board.get(`messages/${id}`, { signal }).json<ThreadView>();

export type PostTo = { channel: string } | { re: string };

export const createPost = (post: PostTo & { id: string; text: string }) =>
  board.post("messages", { json: post }).json<{ message: MessageView }>();

export const listTasks = (signal: AbortSignal) =>
  board.get("tasks", { signal }).json<TasksPage>();

export const createTask = (task: {
  channel: string;
  id: string;
  text: string;
}) => board.post("tasks", { json: task }).json<{ task: MessageView }>();

export const completeTask = async ({
  id,
  result,
}: {
  id: string;
  result: string;
}) => {
  await board.post(`tasks/${id}/unblock`);
  const { claim } = await board
    .post(`tasks/${id}/claim`, { json: {} })
    .json<{ claim: TaskClaim }>();
  return board
    .post(`tasks/${id}/complete`, {
      json: { epoch: claim.epoch, token: claim.token, result },
    })
    .json<{ task: MessageView }>();
};
