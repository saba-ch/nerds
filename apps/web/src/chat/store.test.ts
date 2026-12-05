import type { MessageView } from "@vercel/board";
import { expect, test } from "vitest";
import {
  addMessages,
  addPending,
  addPost,
  addThreads,
  type Board,
  channelThreads,
  dropPending,
  failPending,
  threadReplies,
} from "./store";

const message = (
  id: string,
  version: number,
  re: string | null = null,
  labels: Record<string, string> = {},
) =>
  ({
    id,
    version,
    re,
    labels,
    text: `text ${id}`,
    channel: "general",
    thread: `t${re ?? id}`,
    createdAt: new Date(Date.UTC(2026, 11, 1, 10, 0, Number(id))).toISOString(),
  }) as MessageView;

const empty: Board = { messages: {}, threads: {}, pending: [] };
const view = (board: Board) =>
  channelThreads(board, "general").map(
    (thread) =>
      `${thread.message.id}v${thread.message.version} replies=${thread.replies} last=${thread.last?.id ?? "-"}v${thread.last?.version ?? "-"}`,
  );

test("a new post is listed with no replies, in order of creation", () => {
  const board = addPost(addPost(empty, message("5", 5)), message("3", 3));
  expect(view(board)).toEqual([
    "3v3 replies=0 last=-v-",
    "5v5 replies=0 last=-v-",
  ]);
});

test("a new reply counts on its thread and becomes its last", () => {
  const listed = addThreads(empty, [
    { message: message("1", 1), replies: 1, last: message("2", 2, "1") },
  ]);
  const board = addPost(listed, message("3", 3, "1"));
  expect(view(board)).toEqual(["1v1 replies=2 last=3v3"]);
  expect(threadReplies(board, "1").map((reply) => reply.id)).toEqual([
    "2",
    "3",
  ]);
});

test("a reply the feed brings twice counts once", () => {
  const board = addPost(
    addPost(addPost(empty, message("1", 1)), message("2", 2, "1")),
    message("2", 2, "1"),
  );
  expect(view(board)).toEqual(["1v1 replies=1 last=2v2"]);
});

test("a label change replaces the message wherever it shows", () => {
  const listed = addThreads(empty, [
    { message: message("1", 1), replies: 1, last: message("2", 2, "1") },
  ]);
  const onRoot = addMessages(listed, [
    message("1", 7, null, { "thread.working": "true" }),
  ]);
  const onLast = addMessages(onRoot, [
    message("2", 8, "1", { working: "true" }),
  ]);
  expect(view(onLast)).toEqual(["1v7 replies=1 last=2v8"]);
  expect(threadReplies(onLast, "1")[0]?.labels.working).toBe("true");
});

test("an older view never replaces a newer one, from a page or the feed", () => {
  const newer = addMessages(addPost(empty, message("1", 1)), [
    message("1", 9, null, { working: "true" }),
  ]);
  const stalePage = addThreads(newer, [
    { message: message("1", 1), replies: 0, last: null },
  ]);
  const staleEvent = addMessages(stalePage, [message("1", 4)]);
  expect(view(staleEvent)).toEqual(["1v9 replies=0 last=-v-"]);
});

test("the race: posted and labels.changed 10 ms apart, then a page fetched before both lands", () => {
  const listed = addThreads(empty, [
    { message: message("17", 17), replies: 1, last: message("18", 18, "17") },
  ]);
  const posted = addPost(listed, message("59", 59, "17"));
  const labelled = addMessages(posted, [
    message("59", 60, "17", { working: "true" }),
  ]);
  const rootLabelled = addMessages(labelled, [
    message("17", 61, null, { "thread.working": "true" }),
  ]);
  const stalePage = addThreads(rootLabelled, [
    { message: message("17", 17), replies: 1, last: message("18", 18, "17") },
  ]);
  expect(view(stalePage)).toEqual(["17v61 replies=2 last=59v60"]);
  const freshPage = addThreads(stalePage, [
    {
      message: message("17", 61, null, { "thread.working": "true" }),
      replies: 2,
      last: message("59", 60, "17", { working: "true" }),
    },
  ]);
  expect(view(freshPage)).toEqual(["17v61 replies=2 last=59v60"]);
});

test("an event for a message that is not listed lists nothing", () => {
  const listed = addThreads(empty, [
    { message: message("40", 40), replies: 0, last: null },
  ]);
  const oldRoot = addMessages(listed, [
    message("3", 70, null, { working: "true" }),
  ]);
  const oldReply = addPost(oldRoot, message("71", 71, "3"));
  expect(view(oldReply)).toEqual(["40v40 replies=0 last=-v-"]);
  const loadedEarlier = addThreads(oldReply, [
    {
      message: message("3", 70, null, { working: "true" }),
      replies: 4,
      last: message("71", 71, "3"),
    },
  ]);
  expect(view(loadedEarlier)).toEqual([
    "3v70 replies=4 last=71v71",
    "40v40 replies=0 last=-v-",
  ]);
});

test("a post the feed brings again after its page keeps its count", () => {
  const listed = addThreads(empty, [
    { message: message("1", 1), replies: 2, last: message("3", 3, "1") },
  ]);
  expect(view(addPost(listed, message("1", 1)))).toEqual([
    "1v1 replies=2 last=3v3",
  ]);
});

test("another channel's threads are not listed", () => {
  const other = { ...message("9", 9), channel: "other" } as MessageView;
  expect(view(addPost(addPost(empty, message("1", 1)), other))).toEqual([
    "1v1 replies=0 last=-v-",
  ]);
});

const said = (id: string, re: string | null, text: string, thread: string) =>
  ({ ...message(id, Number(id), re), text, thread }) as MessageView;

const reply = { id: "r1", re: "1", text: "ok" };
const pendingReply = { ...reply, failed: false };

const sending = addPending(addPost(empty, message("1", 1)), reply);

test("a reply the feed brings before the board answers the post replaces the pending one", () => {
  const fed = addPost(sending, said("2", "1", "ok", "t1"));
  expect(fed.pending).toEqual([]);
  const answered = addPost(dropPending(fed, "r1"), said("2", "1", "ok", "t1"));
  expect(answered.pending).toEqual([]);
  expect(view(answered)).toEqual(["1v1 replies=1 last=2v2"]);
});

test("a reply the board answers before the feed brings it replaces the pending one", () => {
  const answered = addPost(
    dropPending(sending, "r1"),
    said("2", "1", "ok", "t1"),
  );
  expect(answered.pending).toEqual([]);
  const fed = addPost(answered, said("2", "1", "ok", "t1"));
  expect(view(fed)).toEqual(["1v1 replies=1 last=2v2"]);
});

test("a failed send stays, and sending it again clears the failure", () => {
  const refused = failPending(sending, "r1");
  expect(refused.pending).toEqual([{ ...reply, failed: true }]);
  const fed = addPost(refused, said("2", "1", "ok", "t1"));
  expect(fed.pending).toEqual([{ ...reply, failed: true }]);
  expect(addPending(fed, reply).pending).toEqual([pendingReply]);
});

test("a reply saying something else, or in another thread, leaves the pending one", () => {
  const fed = addPost(
    addPost(sending, said("2", "1", "no", "t1")),
    said("3", "9", "ok", "t9"),
  );
  expect(fed.pending).toEqual([pendingReply]);
});

test("a reply with a mention the board rewrote still replaces the pending one", () => {
  const typed = { id: "r2", re: "1", text: "ask @ada" };
  const fed = addPost(
    addPending(sending, typed),
    said("2", "1", "ask @[actor-7]", "t1"),
  );
  expect(fed.pending).toEqual([pendingReply]);
});

test("a post the feed brings replaces the pending one with its id", () => {
  const post = { id: "p1", channel: "general", text: "hello" };
  const fed = addPost(addPending(empty, post), said("4", null, "hello", "p1"));
  expect(fed.pending).toEqual([]);
  expect(view(fed)).toEqual(["4v4 replies=0 last=-v-"]);
});
