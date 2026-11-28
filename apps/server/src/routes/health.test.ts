import { expect, test } from "vitest";
import { app } from "../app";

test("GET /health says the server is up", async () => {
  const res = await app.request("/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});
