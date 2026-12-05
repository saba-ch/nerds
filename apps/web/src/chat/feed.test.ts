import { expect, test } from "vitest";
import { updateChannels } from "./feed";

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
