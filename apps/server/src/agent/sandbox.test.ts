import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { afterAll, expect, test, vi } from "vitest";
import { createLocalNetworkSandboxSession } from "./sandbox";

const sandboxId = `test-${randomUUID()}`;
const session = await createLocalNetworkSandboxSession({ sandboxId });

afterAll(() => session.destroy());

test("a command's stdout, stderr and exit code come back", async () => {
  const result = await session.run({
    command: "echo out; echo err >&2; exit 3",
  });
  expect(result).toEqual({ exitCode: 3, stdout: "out\n", stderr: "err\n" });
});

test("commands start in the workspace with HOME one folder up", async () => {
  const result = await session.run({ command: 'pwd; echo "$HOME"' });
  expect(result.stdout).toBe(
    `${session.defaultWorkingDirectory}\n${dirname(session.defaultWorkingDirectory)}\n`,
  );
});

test("the server's environment is not passed to commands", async () => {
  vi.stubEnv("NERDS_SANDBOX_TEST", "server only");
  const result = await session.run({ command: 'echo "$NERDS_SANDBOX_TEST"' });
  vi.unstubAllEnvs();
  expect(result.stdout).toBe("\n");
});

test("files written are read back and seen by commands", async () => {
  await session.writeTextFile({ path: "notes/a.txt", content: "hello" });
  await session.writeBinaryFile({
    path: "b.bin",
    content: new Uint8Array([0, 255, 1]),
  });
  expect(await session.readTextFile({ path: "notes/a.txt" })).toBe("hello");
  expect(await session.readBinaryFile({ path: "b.bin" })).toEqual(
    Buffer.from([0, 255, 1]),
  );
  const result = await session.run({ command: "cat notes/a.txt" });
  expect(result.stdout).toBe("hello");
});

test("an abort kills the command and what it started", async () => {
  const controller = new AbortController();
  const run = session.run({
    command: "sleep 30 & echo $! > sleep.pid",
    abortSignal: controller.signal,
  });
  await vi.waitFor(() =>
    readFile(`${session.defaultWorkingDirectory}/sleep.pid`, "utf8"),
  );
  controller.abort();
  await expect(run).rejects.toThrow();
  const pid = await session.readTextFile({ path: "sleep.pid" });
  expect(() => process.kill(Number(pid), 0)).toThrow();
});

test("creating the same sandbox id again finds its files", async () => {
  const again = await createLocalNetworkSandboxSession({ sandboxId });
  expect(await again.readTextFile({ path: "notes/a.txt" })).toBe("hello");
});
