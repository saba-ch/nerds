import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

test("every missing or invalid setting is listed, then the process exits", async () => {
  vi.stubEnv("NODE_ENV", "prod");
  vi.stubEnv("DATABASE_URL", undefined);
  const exit = vi.spyOn(process, "exit").mockReturnValue(undefined as never);
  const error = vi.spyOn(console, "error").mockReturnValue();
  await import("./env");
  expect(exit).toHaveBeenCalledWith(1);
  expect(error.mock.calls[0]?.[0]).toMatch(
    /Invalid environment[\s\S]*at NODE_ENV[\s\S]*at DATABASE_URL/,
  );
});
