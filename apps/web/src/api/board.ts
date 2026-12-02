import type {
  ChannelsPage,
  ChannelView,
  Me,
  MessageView,
  ThreadsPage,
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

export const createPost = (post: {
  id: string;
  channel: string;
  text: string;
}) => board.post("messages", { json: post }).json<{ message: MessageView }>();
