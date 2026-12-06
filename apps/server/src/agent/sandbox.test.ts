import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import { createVercelNetworkSandboxSessionFromNativeSandbox } from "@ai-sdk/sandbox-vercel";
import { Sandbox } from "@vercel/sandbox";
import { afterAll, describe, expect, test, vi } from "vitest";
import { createLocalNetworkSandboxSession } from "./sandbox";
import { createDockerNetworkSandboxSession } from "./sandbox-docker";

const kinds: [string, typeof createLocalNetworkSandboxSession][] = [
  ["local", createLocalNetworkSandboxSession],
  ["docker", createDockerNetworkSandboxSession],
  [
    "vercel",
    async ({ sandboxId }) => {
      const sandbox = await Sandbox.getOrCreate({
        name: sandboxId,
        resume: true,
        runtime: "node24",
        timeout: 30 * 60 * 1000,
        keepLastSnapshots: { count: 1, deleteEvicted: true },
      });
      return createVercelNetworkSandboxSessionFromNativeSandbox(sandbox);
    },
  ],
];

describe.each(
  kinds.filter(([kind]) => kind !== "vercel" || process.env.VERCEL_OIDC_TOKEN),
)("%s", async (kind, createNetworkSandboxSession) => {
  const sandboxId = `test-${randomUUID()}`;
  const session = await createNetworkSandboxSession({ sandboxId });

  afterAll(() => session.destroy());

  test("a command's stdout, stderr and exit code come back", async () => {
    const result = await session.run({
      command: "echo out; echo err >&2; exit 3",
    });
    expect(result).toEqual({ exitCode: 3, stdout: "out\n", stderr: "err\n" });
  });

  test.skipIf(kind === "vercel")(
    "commands start in the workspace with HOME one folder up",
    async () => {
      const result = await session.run({ command: 'pwd; echo "$HOME"' });
      expect(result.stdout).toBe(
        `${session.defaultWorkingDirectory}\n${dirname(session.defaultWorkingDirectory)}\n`,
      );
    },
  );

  test("the server's environment is not passed to commands", async () => {
    vi.stubEnv("NERDS_SANDBOX_TEST", "server only");
    const result = await session.run({
      command: 'echo "$NERDS_SANDBOX_TEST"',
    });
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
    const binary = await session.readBinaryFile({ path: "b.bin" });
    expect([...(binary ?? [])]).toEqual([0, 255, 1]);
    const result = await session.run({ command: "cat notes/a.txt" });
    expect(result.stdout).toBe("hello");
  });

  test.skipIf(kind === "vercel")(
    "an abort kills the command and what it started",
    async () => {
      const controller = new AbortController();
      const run = session.run({
        command: "sleep 30 & echo $! > sleep.pid; wait",
        abortSignal: controller.signal,
      });
      await vi.waitFor(async () => {
        const written = await session.readTextFile({ path: "sleep.pid" });
        expect(written).toBeTruthy();
      });
      controller.abort();
      await expect(run).rejects.toThrow();
      const pid = await session.readTextFile({ path: "sleep.pid" });
      const signalled = await session.run({ command: `kill -0 ${pid}` });
      expect(signalled.exitCode).toBe(1);
    },
  );

  test("creating the same sandbox id again finds its files", async () => {
    const again = await createNetworkSandboxSession({ sandboxId });
    expect(await again.readTextFile({ path: "notes/a.txt" })).toBe("hello");
  });

  test("after a stop, creating the same sandbox id finds its files", async () => {
    await session.stop();
    const again = await createNetworkSandboxSession({ sandboxId });
    const text = await again.readTextFile({ path: "notes/a.txt" });
    expect(text).toBe("hello");
  });
});
