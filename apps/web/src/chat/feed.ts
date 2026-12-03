import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  BoardEventView,
  ChannelsPage,
  MessageView,
  ThreadsPage,
} from "@vercel/board";
import { boardUrl } from "@/api/board";
import {
  channelsQuery,
  postsQuery,
  tasksQuery,
  threadQuery,
} from "@/queries/board";

export const updateChannels = (
  channels: ChannelsPage | undefined,
  path: string,
) => {
  if (!channels) return channels;
  if (channels.channels.some((channel) => channel.path === path))
    return channels;
  return { ...channels, channels: [...channels.channels, { path }] };
};

export const updatePosts = (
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
  const history = posts.pages.at(-1);
  const oldest = history?.threads[0];
  if (history?.older && oldest && message.createdAt < oldest.message.createdAt)
    return posts;
  return {
    ...posts,
    pages: posts.pages.map((page, index) => {
      if (index > 0) return page;
      const later = page.threads.findIndex(
        (thread) => thread.message.createdAt > message.createdAt,
      );
      const thread = { message, replies: 0, last: null };
      if (later === -1) return { ...page, threads: [...page.threads, thread] };
      return { ...page, threads: page.threads.toSpliced(later, 0, thread) };
    }),
  };
};

export const updateReplies = (
  posts: InfiniteData<ThreadsPage> | undefined,
  type: BoardEventView["type"],
  reply: MessageView,
) => {
  if (!posts || type !== "message.posted") return posts;
  const root = posts.pages
    .flatMap((page) => page.threads)
    .find((thread) => thread.message.id === reply.re);
  if (!root || (root.last && root.last.createdAt >= reply.createdAt))
    return posts;
  return {
    ...posts,
    pages: posts.pages.map((page) => ({
      ...page,
      threads: page.threads.map((thread) => {
        if (thread !== root) return thread;
        return { ...thread, replies: thread.replies + 1, last: reply };
      }),
    })),
  };
};

export const onMessage = async (
  client: QueryClient,
  type: BoardEventView["type"],
  message: MessageView,
) => {
  if (message.re)
    await client.invalidateQueries({
      queryKey: threadQuery(message.re).queryKey,
    });
  const { queryKey } = postsQuery(message.channel);
  const update = message.re ? updateReplies : updatePosts;
  const held = client.getQueryData(queryKey);
  if (held && update(held, type, message) === held) return;
  const fetching = client.isFetching({ queryKey }) > 0;
  if (fetching) await client.cancelQueries({ queryKey });
  client.setQueryData(queryKey, (posts) => update(posts, type, message));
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
        updateChannels(channels, event.payload.channel),
      );
    if (event.message) {
      onMessage(client, event.type, event.message);
      client.invalidateQueries({ queryKey: tasksQuery.queryKey });
    }
  });
  return feed;
};
