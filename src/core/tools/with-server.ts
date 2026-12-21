import { splitCommandLine } from "src/core/tools/command-line.js";
import { intOption } from "src/core/tools/int-option.js";
import { redactText } from "src/core/tools/redact.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const POLL_MS = 100;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

type Wait = { ready: true } | { ready: false; reason: "server-exited" | "server-timeout"; exitCode?: number };

async function waitForServer(
  context: ToolContext,
  port: number,
  seconds: number,
  exited: Promise<number>,
): Promise<Wait> {
  let exitCode: number | undefined;
  void exited.then((code) => {
    exitCode = code;
  });
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (exitCode !== undefined) return { ready: false, reason: "server-exited", exitCode };
    if (await context.probePort(port)) return { ready: true };
    await sleep(POLL_MS);
  }
  return exitCode === undefined
    ? { ready: false, reason: "server-timeout" }
    : { ready: false, reason: "server-exited", exitCode };
}

export const WITH_SERVER_TOOL: ToolDefinition = {
  name: "with-server",
  kind: "builtin",
  summary: "Starts a server, waits for its port, runs a command and always stops the server afterwards.",
  requires: [],
  exitFromOutput: true,
  details: {
    example: 'harnix tool with-server --server "npm run dev" --port 5173 -- <command to run against the server>',
    format:
      "--server is split into an executable and arguments (no shell); the command after -- runs once the port accepts connections and the server is always stopped afterwards. It does not build your app.",
    exitCodes:
      "The exit code of the command after --; 1 when the server exits or the port never opens (reason in the output).",
  },
  timeoutMs: 30 * 60 * 1000,
  args: [
    { name: "--server", type: "string", required: true, description: 'The server command, e.g. "npm run dev".' },
    { name: "--port", type: "string", required: true, description: "The port to wait for on this machine (1-65535)." },
    { name: "--timeout", type: "string", description: "Seconds to wait for the port (default 60, at most 600)." },
    { name: "-- <exe> [args...]", type: "positional", description: "The command to run once the server is up." },
  ],
  run: async (context): Promise<ToolOutput> => {
    const [executable, ...args] = context.parsed.rest;
    if (executable === undefined) {
      throw new ToolUsageError(
        "with-server needs a command after --.",
        "harnix tool with-server --server <cmd> --port <n> -- <exe> [args...]",
      );
    }
    const server = splitCommandLine(String(context.parsed.options["--server"]));
    const port = intOption(context.parsed.options["--port"], "--port", 1, 65535);
    const seconds = intOption(context.parsed.options["--timeout"], "--timeout", 1, 600, 60);
    const running = context.startProcess(server.executable, server.args, { cwd: context.cwd });
    try {
      const wait = await waitForServer(context, port, seconds, running.exited);
      if (!wait.ready) {
        return {
          ok: false,
          exitCode: 1,
          reason: wait.reason,
          serverExitCode: wait.exitCode ?? null,
          serverTail: redactText(running.output()).text.split(/\r?\n/u).slice(-10),
        };
      }
      const result = await context.runProcess(executable, args, { cwd: context.cwd });
      return {
        ok: result.exitCode === 0,
        exitCode: result.exitCode,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        tail: redactText(result.output).text.split(/\r?\n/u).slice(-15),
      };
    } finally {
      await running.stop();
    }
  },
};
