import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  BoardEventView,
  ChannelsPage,
  MessageView,
  ThreadsPage,
} from "@vercel/board";
import { boardUrl } from "@/api/board";
import { channelsQuery, postsQuery } from "@/queries/board";

export const foldChannel = (
  channels: ChannelsPage | undefined,
  path: string,
) => {
  if (!channels) return channels;
  if (channels.channels.some((channel) => channel.path === path))
    return channels;
  return { ...channels, channels: [...channels.channels, { path }] };
};

export const foldMessage = (
  posts: InfiniteData<ThreadsPage> | undefined,
  type: BoardEventView["type"],
  message: MessageView,
) => {
  if (!posts) return posts;
  const held = posts.pages
    .flatMap((page) => page.threads)
    .find((thread) => thread.message.id === message.id);
  if (held && held.message.version >= message.version) return posts;
  if (held)
    return {
      ...posts,
      pages: posts.pages.map((page) => ({
        ...page,
        threads: page.threads.map((thread) => {
          if (thread !== held) return thread;
          return { ...thread, message };
        }),
      })),
    };
  if (type !== "message.posted") return posts;
  return {
    ...posts,
    pages: posts.pages.map((page, index) => {
      if (index > 0) return page;
      return {
        ...page,
        threads: [...page.threads, { message, replies: 0, last: null }],
      };
    }),
  };
};

export const takeMessage = async (
  client: QueryClient,
  type: BoardEventView["type"],
  message: MessageView,
) => {
  const { queryKey } = postsQuery(message.channel);
  const fetching = client.isFetching({ queryKey }) > 0;
  if (fetching) await client.cancelQueries({ queryKey });
  client.setQueryData(queryKey, (posts) => foldMessage(posts, type, message));
  if (fetching) client.invalidateQueries({ queryKey });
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
        foldChannel(channels, event.payload.channel),
      );
    if (event.message) takeMessage(client, event.type, event.message);
  });
  return feed;
};
