import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  BoardEventView,
  ChannelsPage,
  MessageView,
  ThreadsPage,
} from "@vercel/board";
import { boardUrl } from "@/api/board";
import { addMessages, addPost, useBoard } from "@/chat/store";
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
  reply: MessageView,
) => {
  if (!posts) return posts;
  const root = posts.pages
    .flatMap((page) => page.threads)
    .find((thread) => thread.message.id === reply.re);
  if (!root) return posts;
  const held = root.last?.id === reply.id;
  if (
    root.last &&
    (held
      ? root.last.version >= reply.version
      : root.last.createdAt >= reply.createdAt)
  )
    return posts;
  return {
    ...posts,
    pages: posts.pages.map((page) => ({
      ...page,
      threads: page.threads.map((thread) => {
        if (thread !== root) return thread;
        return {
          ...thread,
          replies: held ? thread.replies : thread.replies + 1,
          last: reply,
        };
      }),
    })),
  };
};

export const onMessage = async (
  client: QueryClient,
  type: BoardEventView["type"],
  message: MessageView,
) => {
  await client.invalidateQueries({
    queryKey: threadQuery(message.re ?? message.id).queryKey,
  });
  const { queryKey } = postsQuery(message.channel);
  const update = (posts: InfiniteData<ThreadsPage> | undefined) =>
    message.re
      ? updateReplies(posts, message)
      : updatePosts(posts, type, message);
  const held = client.getQueryData(queryKey);
  if (held && update(held) === held) return;
  const fetching = client.isFetching({ queryKey }) > 0;
  if (fetching) await client.cancelQueries({ queryKey });
  client.setQueryData(queryKey, update);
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
    const { message } = event;
    if (!message) return;
    if (event.type === "message.posted")
      useBoard.setState((board) => addPost(board, message));
    else useBoard.setState((board) => addMessages(board, [message]));
    onMessage(client, event.type, message);
    client.invalidateQueries({ queryKey: tasksQuery.queryKey });
  });
  return feed;
};
