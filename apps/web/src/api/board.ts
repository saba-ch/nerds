import type { ChannelsPage, ChannelView } from "@vercel/board";
import ky from "ky";

const board = ky.create({
  baseUrl: `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/api/board/`,
  credentials: "include",
  retry: 0,
});

export const listChannels = () =>
  board.get("channels", { searchParams: { limit: 500 } }).json<ChannelsPage>();

export const createChannel = (path: string) =>
  board
    .post("channels", { json: { path } })
    .json<{ channel: ChannelView; created: boolean }>();
