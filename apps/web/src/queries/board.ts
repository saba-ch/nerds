import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
} from "@tanstack/react-query";
import {
  createChannel,
  createPost,
  createTask,
  getMe,
  getThread,
  listChannels,
  listPosts,
  listTasks,
  type PostTo,
} from "@/api/board";
import { onMessage } from "@/chat/feed";
import { addMessages, addPost, addThreads, useBoard } from "@/chat/store";

export const meQuery = queryOptions({
  queryKey: ["board", "me"],
  queryFn: getMe,
  staleTime: Number.POSITIVE_INFINITY,
});

export const channelsQuery = queryOptions({
  queryKey: ["board", "channels"],
  queryFn: listChannels,
});

export const createChannelMutation = mutationOptions({
  mutationFn: createChannel,
  onSuccess: (_data, _path, _onMutateResult, { client }) =>
    client.invalidateQueries({ queryKey: channelsQuery.queryKey }),
});

export const postsQuery = (channel: string) =>
  infiniteQueryOptions({
    queryKey: ["board", "posts", channel],
    queryFn: async ({ pageParam, signal }) => {
      const page = await listPosts(channel, pageParam, signal);
      useBoard.setState((board) => addThreads(board, page.threads));
      return page;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.older,
  });

export const threadQuery = (id: string) =>
  queryOptions({
    queryKey: ["board", "thread", id],
    queryFn: async ({ signal }) => {
      const thread = await getThread(id, signal);
      useBoard.setState((board) =>
        addMessages(board, [thread.message, ...thread.replies]),
      );
      return thread;
    },
  });

export const createPostMutation = (to: PostTo) =>
  mutationOptions({
    mutationKey: ["board", "post", to],
    mutationFn: createPost,
    gcTime: Number.POSITIVE_INFINITY,
    onSuccess: ({ message }, _post, _onMutateResult, { client }) => {
      useBoard.setState((board) => addPost(board, message));
      return onMessage(client, "message.posted", message);
    },
  });

export const tasksQuery = queryOptions({
  queryKey: ["board", "tasks"],
  queryFn: ({ signal }) => listTasks(signal),
});

export const createTaskMutation = mutationOptions({
  mutationFn: createTask,
  onSuccess: ({ task }, _task, _onMutateResult, { client }) => {
    useBoard.setState((board) => addPost(board, task));
    return Promise.all([
      client.invalidateQueries({ queryKey: tasksQuery.queryKey }),
      onMessage(client, "message.posted", task),
    ]);
  },
});
