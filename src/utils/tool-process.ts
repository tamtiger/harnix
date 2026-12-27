import { spawn } from "node:child_process";
import { win32 } from "node:path";

import {
  CommandNotFoundError,
  findOnPath,
  killProcessTree,
  resolveInvocation,
  runCheckProcess,
  type CheckProcessDependencies,
  type Invocation,
} from "src/utils/check-runner.js";

/** The one place `harnix tool` starts a child process: an executable and an argument array, never a shell. */
export interface ToolProcessOptions {
  cwd: string;
  /** Milliseconds before the process tree is ended; clamped to {@link MAX_TOOL_TIMEOUT_MS}. */
  timeoutMs?: number;
  /** Characters of output kept (the tail); clamped to {@link MAX_TOOL_OUTPUT}. */
  outputLimit?: number;
  /** Keep the whole standard output (up to {@link MAX_WHOLE_OUTPUT}) without the error stream: a listing to parse. */
  whole?: true;
  /** Keep up to {@link MAX_LOG_OUTPUT} of both streams: a test or build log, where the first error is far from the end. */
  log?: true;
  /** Variables merged over the current environment for the child; absent means the child inherits it unchanged. */
  env?: Record<string, string>;
}

export interface ToolProcessResult {
  exitCode: number;
  output: string;
  timedOut: boolean;
  durationMs: number;
}

export type ToolProcessRunner = (
  executable: string,
  args: readonly string[],
  options: ToolProcessOptions,
) => Promise<ToolProcessResult>;

export const DEFAULT_TOOL_TIMEOUT_MS = 5 * 60 * 1000;
export const MAX_TOOL_TIMEOUT_MS = 30 * 60 * 1000;
export const DEFAULT_TOOL_OUTPUT = 16_384;
export const MAX_TOOL_OUTPUT = 65_536;
export const MAX_WHOLE_OUTPUT = 16 * 1024 * 1024;
export const MAX_LOG_OUTPUT = 4 * 1024 * 1024;
const TIMED_OUT = 124;

function clamp(value: number | undefined, fallback: number, max: number): number {
  if (value === undefined || !Number.isFinite(value) || value < 1) return fallback;
  return Math.min(Math.floor(value), max);
}

function keptOutput(options: ToolProcessOptions): number {
  if (options.whole === true) return MAX_WHOLE_OUTPUT;
  if (options.log === true) return MAX_LOG_OUTPUT;
  return clamp(options.outputLimit, DEFAULT_TOOL_OUTPUT, MAX_TOOL_OUTPUT);
}

/** Runs one command with a time and output limit; executable lookup and Windows shims follow `check-runner`. */
export async function runToolProcess(
  executable: string,
  args: readonly string[],
  options: ToolProcessOptions,
  dependencies: CheckProcessDependencies = {},
  now: () => number = Date.now,
): Promise<ToolProcessResult> {
  if (executable.trim() === "" || /[\r\n\0]/u.test(executable))
    throw new Error("Tool process needs one executable name.");
  const timeoutMs = clamp(options.timeoutMs, DEFAULT_TOOL_TIMEOUT_MS, MAX_TOOL_TIMEOUT_MS);
  const limit = keptOutput(options);
  const started = now();
  const result = await runCheckProcess(executable, args, options.cwd, {
    ...dependencies,
    timeoutMs,
    ...(options.whole === true ? { stdoutLimit: MAX_WHOLE_OUTPUT } : {}),
    ...(options.log === true ? { outputLimit: MAX_LOG_OUTPUT } : {}),
    ...(options.env === undefined ? {} : { env: options.env }),
  });
  return {
    exitCode: result.exitCode,
    output: result.output.slice(-limit),
    timedOut: result.exitCode === TIMED_OUT && result.output.includes("[timed out]"),
    durationMs: Math.max(0, now() - started),
  };
}

/** A process that keeps running while a tool does other work (a dev server); stopped with its whole tree. */
export interface RunningToolProcess {
  pid: number | undefined;
  /** Resolves with the exit code when the process ends by itself or after `stop`. */
  exited: Promise<number>;
  /** The tail of what the process printed so far. */
  output: () => string;
  stop: () => Promise<void>;
}

export type ToolProcessStarter = (
  executable: string,
  args: readonly string[],
  options: Pick<ToolProcessOptions, "cwd" | "outputLimit" | "env">,
) => RunningToolProcess;

const START_GRACE_MS = 3000;

/** Starts a long-running process without a shell; a program that cannot start ends at once with exit code 127. */
export function startToolProcess(
  executable: string,
  args: readonly string[],
  options: Pick<ToolProcessOptions, "cwd" | "outputLimit" | "env">,
  platform: NodeJS.Platform = process.platform,
): RunningToolProcess {
  if (executable.trim() === "" || /[\r\n\0]/u.test(executable))
    throw new Error("Tool process needs one executable name.");
  const limit = clamp(options.outputLimit, DEFAULT_TOOL_OUTPUT, MAX_TOOL_OUTPUT);
  let invocation: Invocation;
  try {
    invocation = resolveInvocation(executable, args, platform, platform === "win32" ? findOnPath : undefined);
  } catch (error: unknown) {
    if (!(error instanceof CommandNotFoundError)) throw error;
    return ended(127, error.message);
  }
  const file =
    platform === "win32" && invocation.executable === "cmd.exe"
      ? win32.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "cmd.exe")
      : invocation.executable;
  let output = "";
  // Unlike a check, stdin stays open: some dev servers and watchers stop as soon as it closes, and `stop` ends the tree.
  const child = spawn(file, invocation.args, {
    cwd: options.cwd,
    shell: false,
    windowsHide: true,
    ...(options.env === undefined ? {} : { env: { ...process.env, ...options.env } }),
    ...(platform === "win32" ? {} : { detached: true }),
    ...(invocation.verbatim ? { windowsVerbatimArguments: true } : {}),
  });
  const collect = (chunk: Buffer): void => {
    output = (output + chunk.toString("utf8")).slice(-limit);
  };
  child.stdout?.on("data", collect);
  child.stderr?.on("data", collect);
  const exited = new Promise<number>((resolveExit) => {
    child.once("error", (error: NodeJS.ErrnoException) => {
      output =
        `${output}\nCould not start ${executable}${typeof error.code === "string" ? ` (${error.code})` : ""}`.slice(
          -limit,
        );
      resolveExit(127);
    });
    child.once("close", (code) => resolveExit(code ?? 1));
  });
  return {
    pid: child.pid,
    exited,
    output: () => output,
    stop: async () => {
      if (child.pid !== undefined && child.exitCode === null) killProcessTree(child.pid, platform);
      await Promise.race([exited, new Promise((resolveWait) => setTimeout(resolveWait, START_GRACE_MS).unref())]);
    },
  };
}

function ended(exitCode: number, message: string): RunningToolProcess {
  return { pid: undefined, exited: Promise.resolve(exitCode), output: () => message, stop: () => Promise.resolve() };
}
