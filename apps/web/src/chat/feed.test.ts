import type { MessageView, ThreadsPage } from "@vercel/board";
import { expect, test } from "vitest";
import { updateChannels, updatePosts, updateReplies } from "./feed";

const message = (
  id: string,
  version: number,
  text: string,
  second = Number(id),
) =>
  ({
    id,
    version,
    text,
    channel: "general",
    thread: `t${id}`,
    createdAt: new Date(Date.UTC(2026, 11, 1, 10, 0, second)).toISOString(),
  }) as MessageView;

const page = (
  older: string | null,
  ...messages: MessageView[]
): ThreadsPage => ({
  threads: messages.map((message) => ({ message, replies: 0, last: null })),
  cursor: "9",
  older,
});

const texts = (posts: { pages: ThreadsPage[] } | undefined) =>
  posts?.pages.map((page) => page.threads.map((thread) => thread.message.text));

const posts = {
  pages: [
    page("3.3", message("3", 3, "three"), message("4", 4, "four")),
    page(null, message("1", 1, "one"), message("2", 2, "two")),
  ],
  pageParams: [undefined, "3.3"],
};

test("a new post goes to the end of the latest page", () => {
  const next = updatePosts(posts, "message.posted", message("5", 5, "five"));
  expect(texts(next)).toEqual([
    ["three", "four", "five"],
    ["one", "two"],
  ]);
});

test("a new post goes before a held post the board made later", () => {
  const next = updatePosts(
    posts,
    "message.posted",
    message("5", 5, "between", 3.5),
  );
  expect(texts(next)).toEqual([
    ["three", "between", "four"],
    ["one", "two"],
  ]);
});

test("a new post goes after a held post the board made at the same time", () => {
  const next = updatePosts(posts, "message.posted", message("5", 5, "tie", 3));
  expect(texts(next)).toEqual([
    ["three", "tie", "four"],
    ["one", "two"],
  ]);
});

test("a replaced message does not move", () => {
  const next = updatePosts(
    posts,
    "message.edited",
    message("3", 7, "three!", 9),
  );
  expect(texts(next)).toEqual([
    ["three!", "four"],
    ["one", "two"],
  ]);
});

test("a post from before the loaded history is not added", () => {
  const latest = {
    pages: [page("3.3", message("3", 3, "three"), message("4", 4, "four"))],
    pageParams: [undefined],
  };
  expect(updatePosts(latest, "message.posted", message("1", 1, "one"))).toBe(
    latest,
  );
});

test("a post that is already held is not added again", () => {
  expect(updatePosts(posts, "message.posted", message("4", 4, "four"))).toBe(
    posts,
  );
});

test("a higher version replaces the held message in place", () => {
  const next = updatePosts(posts, "message.edited", message("2", 7, "two!"));
  expect(texts(next)).toEqual([
    ["three", "four"],
    ["one", "two!"],
  ]);
});

test("a lower version never replaces a higher one", () => {
  const edited = updatePosts(posts, "message.edited", message("2", 7, "two!"));
  expect(updatePosts(edited, "message.posted", message("2", 2, "two"))).toBe(
    edited,
  );
});

test("a change to a message that is not loaded is not added", () => {
  expect(updatePosts(posts, "message.edited", message("0", 8, "zero!"))).toBe(
    posts,
  );
});

test("a channel that is not loaded stores nothing", () => {
  expect(
    updatePosts(undefined, "message.posted", message("5", 5, "five")),
  ).toBeUndefined();
});

const reply = (id: string, version: number, text: string, re = "3") => ({
  ...message(id, version, text),
  re,
});

const counts = (posts: { pages: ThreadsPage[] } | undefined) =>
  posts?.pages.map((page) =>
    page.threads.map((thread) => [thread.replies, thread.last?.id ?? null]),
  );

test("a reply counts on its root and becomes its last", () => {
  const next = updateReplies(posts, reply("5", 5, "five"));
  expect(counts(next)).toEqual([
    [
      [1, "5"],
      [0, null],
    ],
    [
      [0, null],
      [0, null],
    ],
  ]);
});

test("a reply already counted is not counted again", () => {
  const once = updateReplies(posts, reply("5", 5, "five"));
  expect(updateReplies(once, reply("5", 5, "five"))).toBe(once);
});

test("a higher version replaces the last reply and is not counted", () => {
  const once = updateReplies(posts, reply("5", 5, "five"));
  const next = updateReplies(once, {
    ...reply("5", 6, "five"),
    labels: { working: "true" },
  });
  expect(counts(next)).toEqual(counts(once));
  expect(next?.pages[0]?.threads[0]?.last?.labels).toEqual({ working: "true" });
});

test("a lower version never replaces a higher last reply", () => {
  const changed = updateReplies(posts, reply("5", 6, "five"));
  expect(updateReplies(changed, reply("5", 5, "five"))).toBe(changed);
});

test("a change to a reply from before the last is not counted", () => {
  const once = updateReplies(posts, reply("5", 5, "five"));
  expect(updateReplies(once, reply("4", 6, "four"))).toBe(once);
});

const channels = {
  channels: [{ path: "general" }],
  cursor: "9",
  next: null,
};

test("a created channel is added to the list", () => {
  expect(updateChannels(channels, "clients/acme")?.channels).toEqual([
    { path: "general" },
    { path: "clients/acme" },
  ]);
});

test("a channel already in the list is not added again", () => {
  expect(updateChannels(channels, "general")).toBe(channels);
});
