import { expect, test } from "vitest";
import { startsNewStretch } from "./marker";

const at = (day: number, hour: number, minute: number) =>
  new Date(2026, 10, day, hour, minute).toISOString();

test("the first post starts a stretch", () => {
  expect(startsNewStretch(undefined, at(3, 9, 0))).toBe(true);
});

test("a post within the hour on the same day does not", () => {
  expect(startsNewStretch(at(3, 9, 0), at(3, 10, 0))).toBe(false);
});

test("a post more than an hour later does", () => {
  expect(startsNewStretch(at(3, 9, 0), at(3, 10, 1))).toBe(true);
});

test("a post on the next day does, however soon", () => {
  expect(startsNewStretch(at(3, 23, 58), at(4, 0, 2))).toBe(true);
});
