import { expect, test } from "vitest";
import { WebProvider } from "./web-provider";

const web = new WebProvider(() => {});

test("a target is a thread in the channel before its last colon", async () => {
  expect(await web.resolveTarget("www/api:12")).toEqual({
    target: "www/api:12",
    channel: "www/api",
    kind: "thread",
  });
});
