import { afterAll, expect, test } from "vitest";
import { app } from "./app.ts";
import { pool } from "./db/index.ts";

afterAll(() => pool.end());

test("GET /health reports ok when the database answers", async () => {
  const res = await app.request("/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});
