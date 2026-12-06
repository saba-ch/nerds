import { spawn } from "node:child_process";
import { once } from "node:events";
import * as fs from "node:fs/promises";
import { constants } from "node:os";
import { dirname, resolve } from "node:path";
import { Readable, Writable } from "node:stream";
import type { HarnessV1NetworkSandboxSession } from "@ai-sdk/harness";
import {
  extractLines,
  type Experimental_SandboxProcess as SandboxProcess,
  type Experimental_SandboxSession as SandboxSession,
} from "@ai-sdk/provider-utils";
import { createVercelNetworkSandboxSessionFromNativeSandbox } from "@ai-sdk/sandbox-vercel";
import { Sandbox } from "@vercel/sandbox";
import { env } from "../lib/env";
import { createDockerNetworkSandboxSession } from "./sandbox-docker";

export async function createLocalNetworkSandboxSession({
  sandboxId,
}: {
  sandboxId: string;
}) {
  const home = resolve(env.SANDBOX_DIR, sandboxId);
  const workspace = resolve(home, "workspace");
  await fs.mkdir(workspace, { recursive: true });
  const running = new Set<SandboxProcess>();

  const restricted: SandboxSession = {
    description: "Commands run in bash on the server's machine.",
    spawn: async (options) => {
      const child = spawn("bash", ["-c", options.command], {
        cwd: resolve(workspace, options.workingDirectory ?? "."),
        env: {
          PATH: process.env.PATH,
          HOME: home,
          LANG: "C.UTF-8",
          ...options.env,
        },
        detached: true,
      });
      if (!options.stdin) child.stdin.end();
      const closed = once(child, "close");
      const sandboxProcess = {
        stdin: Writable.toWeb(child.stdin),
        stdout: Readable.toWeb(child.stdout),
        stderr: Readable.toWeb(child.stderr),
        wait: async () => {
          await closed;
          options.abortSignal?.throwIfAborted();
          return {
            exitCode:
              child.exitCode ??
              128 + constants.signals[child.signalCode as NodeJS.Signals],
          };
        },
        kill: async () => {
          if (running.has(sandboxProcess))
            process.kill(-(child.pid as number), "SIGKILL");
        },
      };
      running.add(sandboxProcess);
      child.on("close", () => running.delete(sandboxProcess));
      options.abortSignal?.addEventListener("abort", sandboxProcess.kill);
      return sandboxProcess;
    },
    run: async (options) => {
      const sandboxProcess = await restricted.spawn(options);
      const [stdout, stderr, { exitCode }] = await Promise.all([
        new Response(sandboxProcess.stdout).text(),
        new Response(sandboxProcess.stderr).text(),
        sandboxProcess.wait(),
      ]);
      return { exitCode, stdout, stderr };
    },
    readBinaryFile: ({ path }) =>
      fs.readFile(resolve(workspace, path)).catch(() => null),
    readFile: async ({ path }) => {
      const file = await fs
        .readFile(resolve(workspace, path))
        .catch(() => null);
      return file && new Blob([file]).stream();
    },
    readTextFile: async ({ path, encoding, startLine, endLine }) => {
      const file = await restricted.readBinaryFile({ path });
      return (
        file &&
        extractLines({
          text: new TextDecoder(encoding).decode(file),
          startLine,
          endLine,
        })
      );
    },
    writeBinaryFile: async ({ path, content }) => {
      await fs.mkdir(dirname(resolve(workspace, path)), { recursive: true });
      await fs.writeFile(resolve(workspace, path), content);
    },
    writeFile: async ({ path, content }) => {
      await fs.mkdir(dirname(resolve(workspace, path)), { recursive: true });
      await fs.writeFile(resolve(workspace, path), content);
    },
    writeTextFile: async ({ path, content }) => {
      await fs.mkdir(dirname(resolve(workspace, path)), { recursive: true });
      await fs.writeFile(resolve(workspace, path), content);
    },
    stat: async ({ path }) => {
      const found = await fs.stat(resolve(workspace, path)).catch(() => null);
      if (!found) return null;
      if (found.isFile()) return { type: "file", size: found.size };
      if (found.isDirectory()) return { type: "directory", size: found.size };
      return { type: "other", size: found.size };
    },
    listDirectory: async ({ path }) => {
      const entries = await fs
        .readdir(resolve(workspace, path), { withFileTypes: true })
        .catch(() => null);
      if (!entries) return null;
      return entries.map((entry) => {
        if (entry.isFile()) return { name: entry.name, type: "file" };
        if (entry.isDirectory()) return { name: entry.name, type: "directory" };
        if (entry.isSymbolicLink())
          return { name: entry.name, type: "symlink" };
        return { name: entry.name, type: "other" };
      });
    },
    deleteFile: ({ path }) =>
      fs.unlink(resolve(workspace, path)).then(
        () => true,
        () => false,
      ),
  };

  const session: HarnessV1NetworkSandboxSession = {
    ...restricted,
    id: sandboxId,
    defaultWorkingDirectory: workspace,
    ports: [],
    getPortEndpoint: async ({ port, protocol = "http" }) => ({
      url: `${protocol}://127.0.0.1:${port}`,
    }),
    getPortUrl: async ({ port, protocol = "http" }) =>
      `${protocol}://127.0.0.1:${port}`,
    stop: async () => {
      await Promise.all(
        [...running].map((sandboxProcess) => sandboxProcess.kill()),
      );
    },
    destroy: async () => {
      await session.stop();
      await fs.rm(home, { recursive: true, force: true });
    },
    restricted: () => restricted,
  };
  return session;
}

export const createNetworkSandboxSession = {
  local: createLocalNetworkSandboxSession,
  docker: createDockerNetworkSandboxSession,
  vercel: async ({ sandboxId }: { sandboxId: string }) => {
    const sandbox = await Sandbox.getOrCreate({
      name: sandboxId,
      resume: true,
      runtime: "node24",
      timeout: 30 * 60 * 1000,
      keepLastSnapshots: { count: 1, deleteEvicted: true },
    });
    return createVercelNetworkSandboxSessionFromNativeSandbox(sandbox);
  },
}[env.SANDBOX_KIND];
