import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
} from "@tanstack/react-query";
import {
  createChannel,
  createPost,
  getMe,
  listChannels,
  listPosts,
} from "@/api/board";
import { takeMessage } from "@/chat/feed";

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
    queryFn: ({ pageParam, signal }) => listPosts(channel, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.older,
  });

export const createPostMutation = (channel: string) =>
  mutationOptions({
    mutationKey: ["board", "post", channel],
    mutationFn: createPost,
    gcTime: Number.POSITIVE_INFINITY,
    onSuccess: ({ message }, _post, _onMutateResult, { client }) =>
      takeMessage(client, "message.posted", message),
  });
