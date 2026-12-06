import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { posix } from "node:path";
import { PassThrough, Readable, Writable } from "node:stream";
import { buffer } from "node:stream/consumers";
import {
  HarnessCapabilityUnsupportedError,
  type HarnessV1NetworkSandboxSession,
} from "@ai-sdk/harness";
import {
  extractLines,
  type Experimental_SandboxDirectoryEntry as SandboxDirectoryEntry,
  type Experimental_SandboxFileStat as SandboxFileStat,
  type Experimental_SandboxSession as SandboxSession,
} from "@ai-sdk/provider-utils";
import Docker from "dockerode";
import { env } from "../lib/env";

// The scripts are @ai-sdk/sandbox-vercel's (Apache-2.0). They exit 3 for a
// missing path and 4 for a path of the wrong type.
const EXIT_MISSING_FUNCTION = `
exit_missing() {
  error=$(LC_ALL=C; : 2>&1 < "$1")
  case $error in
    *": No such file or directory" | *": Not a directory") exit 3 ;;
  esac
  echo "\${error:-Cannot access $1}" >&2
  exit 1
}
`;

const STAT_SCRIPT = `${EXIT_MISSING_FUNCTION}
[ -e "$1" ] || exit_missing "$1"
if [ -f "$1" ]; then type=file; elif [ -d "$1" ]; then type=directory; else type=other; fi
size=$(stat -L -c %s -- "$1" 2>/dev/null || stat -L -f %z -- "$1") || exit 1
printf '%s %s' "$type" "$size"
`;

const LIST_DIRECTORY_SCRIPT = `${EXIT_MISSING_FUNCTION}
if [ ! -d "$1" ]; then
  [ -e "$1" ] || exit_missing "$1"
  echo "Not a directory" >&2
  exit 4
fi
case $1 in /*) dir=$1 ;; *) dir=./$1 ;; esac
cd -P -- "$dir" || exit 1
[ -r . ] || { echo "Permission denied" >&2; exit 1; }
shopt -s dotglob nullglob
for name in *; do
  if [ -L "$name" ]; then type=symlink
  elif [ -f "$name" ]; then type=file
  elif [ -d "$name" ]; then type=directory
  else type=other
  fi
  printf '%s %s\\0' "$type" "$name"
done
`;

const DELETE_FILE_SCRIPT = `${EXIT_MISSING_FUNCTION}
if [ -d "$1" ] && [ ! -L "$1" ]; then
  echo "Is a directory" >&2
  exit 4
fi
[ -e "$1" ] || [ -L "$1" ] || exit_missing "$1"
rm -f -- "$1"
`;

const docker = new Docker();

export async function createDockerNetworkSandboxSession({
  sandboxId,
}: {
  sandboxId: string;
}) {
  const container = docker.getContainer(`nerds-sandbox-${sandboxId}`);

  await docker
    .createNetwork({
      Name: "nerds-sandbox",
      Options: { "com.docker.network.bridge.enable_icc": "false" },
    })
    .catch((error) => {
      if (error.statusCode !== 409) throw error;
    });

  await docker
    .createContainer({
      name: `nerds-sandbox-${sandboxId}`,
      Image: env.SANDBOX_DOCKER_IMAGE,
      Cmd: ["sleep", "infinity"],
      User: "node",
      WorkingDir: "/home/node/workspace",
      HostConfig: {
        Init: true,
        AutoRemove: true,
        NetworkMode: "nerds-sandbox",
        Memory: 2 * 1024 ** 3,
        NanoCpus: 2e9,
        PidsLimit: 1024,
        CapDrop: ["ALL"],
        SecurityOpt: ["no-new-privileges"],
        Mounts: [
          {
            Type: "volume",
            Source: `nerds-sandbox-${sandboxId}`,
            Target: "/home/node",
          },
        ],
      },
    })
    .then(
      (created) => created.start(),
      (error) => {
        if (error.statusCode === 404)
          throw new Error(
            `The image ${env.SANDBOX_DOCKER_IMAGE} is missing. Run pnpm sandbox:build.`,
            { cause: error },
          );
        if (error.statusCode !== 409) throw error;
      },
    );

  const restricted: SandboxSession = {
    description: "Commands run in bash in a Docker container.",
    spawn: async (options) => {
      const group = `/tmp/${randomUUID()}`;
      const exec = await container.exec({
        Cmd: [
          "bash",
          "-c",
          'echo $$ > "$0"; exec bash -c "$1"',
          group,
          options.command,
        ],
        Env: Object.entries(options.env ?? {}).map(
          ([key, value]) => `${key}=${value}`,
        ),
        WorkingDir: posix.resolve(
          "/home/node/workspace",
          options.workingDirectory ?? ".",
        ),
        AttachStdout: true,
        AttachStderr: true,
        AttachStdin: options.stdin === true,
      });
      const stream = await exec.start({
        hijack: true,
        stdin: options.stdin === true,
      });
      const stdout = new PassThrough();
      const stderr = new PassThrough();
      docker.modem.demuxStream(stream, stdout, stderr);
      const ended = once(stream, "end").then(() => {
        stdout.end();
        stderr.end();
        options.abortSignal?.removeEventListener("abort", sandboxProcess.kill);
      });
      const sandboxProcess = {
        stdin: Writable.toWeb(stream),
        stdout: Readable.toWeb(stdout),
        stderr: Readable.toWeb(stderr),
        wait: async () => {
          await ended;
          options.abortSignal?.throwIfAborted();
          const { ExitCode } = await exec.inspect();
          return { exitCode: ExitCode as number };
        },
        kill: async () => {
          const killing = await container.exec({
            Cmd: ["bash", "-c", 'kill -KILL -- -"$(cat "$0")"', group],
          });
          await killing.start({});
        },
      };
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
    readBinaryFile: async ({ path }) => {
      const sandboxProcess = await restricted.spawn({
        command: 'cat -- "$path"',
        env: { path },
      });
      const [file, { exitCode }] = await Promise.all([
        buffer(sandboxProcess.stdout),
        sandboxProcess.wait(),
      ]);
      return exitCode === 0 ? file : null;
    },
    readFile: async ({ path }) => {
      const file = await restricted.readBinaryFile({ path });
      return file && ReadableStream.from([file]);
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
      const sandboxProcess = await restricted.spawn({
        command: 'mkdir -p -- "$(dirname -- "$path")" && cat > "$path"',
        env: { path },
        stdin: true,
      });
      const writer = sandboxProcess.stdin.getWriter();
      await writer.write(content);
      await writer.close();
      const [stderr, { exitCode }] = await Promise.all([
        new Response(sandboxProcess.stderr).text(),
        sandboxProcess.wait(),
      ]);
      if (exitCode !== 0)
        throw new Error(`Failed to write ${path}: ${stderr.trim()}`);
    },
    writeFile: async ({ path, content }) => {
      const bytes = await new Response(content).bytes();
      await restricted.writeBinaryFile({ path, content: bytes });
    },
    writeTextFile: async ({ path, content }) => {
      await restricted.writeBinaryFile({
        path,
        content: new TextEncoder().encode(content),
      });
    },
    stat: async ({ path }) => {
      const { exitCode, stdout, stderr } = await restricted.run({
        command: `set -- "$path"\n${STAT_SCRIPT}`,
        env: { path },
      });
      if (exitCode === 3) return null;
      if (exitCode !== 0)
        throw new Error(`Failed to stat ${path}: ${stderr.trim()}`);
      const [type, size] = stdout.split(" ");
      return { type: type as SandboxFileStat["type"], size: Number(size) };
    },
    listDirectory: async ({ path }) => {
      const { exitCode, stdout, stderr } = await restricted.run({
        command: `set -- "$path"\n${LIST_DIRECTORY_SCRIPT}`,
        env: { path },
      });
      if (exitCode === 3) return null;
      if (exitCode !== 0)
        throw new Error(`Failed to list ${path}: ${stderr.trim()}`);
      return stdout
        .split("\0")
        .filter((record) => record !== "")
        .map((record) => {
          const separator = record.indexOf(" ");
          return {
            name: record.slice(separator + 1),
            type: record.slice(0, separator) as SandboxDirectoryEntry["type"],
          };
        });
    },
    deleteFile: async ({ path }) => {
      const { exitCode, stderr } = await restricted.run({
        command: `set -- "$path"\n${DELETE_FILE_SCRIPT}`,
        env: { path },
      });
      if (exitCode === 3) return false;
      if (exitCode !== 0)
        throw new Error(`Failed to delete ${path}: ${stderr.trim()}`);
      return true;
    },
  };

  const session: HarnessV1NetworkSandboxSession = {
    ...restricted,
    id: sandboxId,
    defaultWorkingDirectory: "/home/node/workspace",
    ports: [],
    getPortEndpoint: async ({ port }) => {
      throw new HarnessCapabilityUnsupportedError({
        message: `Port ${port} is not exposed on this sandbox.`,
      });
    },
    getPortUrl: async ({ port }) => {
      throw new HarnessCapabilityUnsupportedError({
        message: `Port ${port} is not exposed on this sandbox.`,
      });
    },
    stop: async () => {
      await container.remove({ force: true });
    },
    destroy: async () => {
      await session.stop();
      await docker.getVolume(`nerds-sandbox-${sandboxId}`).remove();
    },
    restricted: () => restricted,
  };
  return session;
}
