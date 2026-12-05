import type { QueryClient } from "@tanstack/react-query";
import type { BoardEventView, ChannelsPage } from "@vercel/board";
import { boardUrl } from "@/api/board";
import { addMessages, addPost, useBoard } from "@/chat/store";
import { channelsQuery, tasksQuery } from "@/queries/board";

export const updateChannels = (
  channels: ChannelsPage | undefined,
  path: string,
) => {
  if (!channels) return channels;
  if (channels.channels.some((channel) => channel.path === path))
    return channels;
  return { ...channels, channels: [...channels.channels, { path }] };
};

export const openFeed = (client: QueryClient, after: string) => {
  const feed = new EventSource(`${boardUrl}events?all=true&after=${after}`, {
    withCredentials: true,
  });
  let dropped = false;
  feed.onerror = () => {
    dropped = true;
  };
  feed.onopen = () => {
    if (!dropped) return;
    dropped = false;
    client.invalidateQueries({ queryKey: ["board"] });
  };
  feed.addEventListener("board", ({ data }) => {
    const event: BoardEventView = JSON.parse(data);
    if (event.type === "channel.created")
      client.setQueryData(channelsQuery.queryKey, (channels) =>
        updateChannels(channels, event.payload.channel),
      );
    const { message } = event;
    if (!message) return;
    if (event.type === "message.posted")
      useBoard.setState((board) => addPost(board, message));
    else useBoard.setState((board) => addMessages(board, [message]));
    client.invalidateQueries({ queryKey: tasksQuery.queryKey });
  });
  return feed;
};
