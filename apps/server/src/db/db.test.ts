import { sql } from "drizzle-orm";
import { afterAll, expect, test } from "vitest";
import { db, pool } from "./index.ts";

afterAll(() => pool.end());

test("the database answers a query", async () => {
  const result = await db.execute<{ one: number }>(sql`select 1 as one`);
  expect(result.rows).toEqual([{ one: 1 }]);
});
