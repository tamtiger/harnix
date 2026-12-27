import { existsSync } from "node:fs";
import { join } from "node:path";

import { redactText } from "src/core/tools/redact.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { MAX_LOG_OUTPUT } from "src/utils/tool-process.js";

const PROBLEM_LINE = /\b(?:error|errors|fail|failed|failure|exception|fatal|panic|traceback|npm err)\b/iu;
/** Totals of a clean run ("ℹ fail 0", "0 errors", "failed: 0") name a failure word without reporting one. */
const ZERO_TOTAL =
  /\b(?:errors?|fail(?:ed|ures?)?|exceptions?)\b\s*[:=]?\s*0\b(?![.:])|(?<![\d.])0 (?:errors?|fail(?:ed|ures?)?|exceptions?)\b/giu;
const MAX_REPEAT = 10;

const isProblem = (line: string): boolean => PROBLEM_LINE.test(line.replace(ZERO_TOTAL, ""));
export const TOOL_LOG_PATH = ".harnix/tmp/tool-logs/run-summary.log";

function positive(value: string | true | undefined, fallback: number, max: number, name: string): number {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw new ToolUsageError(`${name} must be an integer from 1 to ${max}.`, `${name} ${fallback}`);
  }
  return number;
}

export const RUN_SUMMARY_TOOL: ToolDefinition = {
  name: "run-summary",
  kind: "builtin",
  summary: "Runs a command without a shell and prints its exit code, the problem lines and the tail of its output.",
  requires: [],
  exitFromOutput: true,
  details: {
    example: "harnix tool run-summary --repeat 3 -- pnpm exec vitest run test/unit/a.test.ts",
    format:
      "The command comes after a bare -- and runs without a shell. The summary, tail and log describe the first failing run; with --repeat N the output adds runs, failures and exitCodes (report N/M red). outputCut: the output passed 4 MiB, so problem lines before that are missing.",
    exitCodes: "The exit code of the command (the first non-zero one with --repeat); 2 usage error.",
  },
  args: [
    { name: "--max-lines", type: "string", description: "Problem lines to keep (default 20, at most 200)." },
    { name: "--tail", type: "string", description: "Lines of output tail to keep (default 15, at most 200)." },
    {
      name: "--timeout",
      type: "string",
      description: "Seconds before the command is ended (default 300, at most 1800).",
    },
    {
      name: "--repeat",
      type: "string",
      description:
        "Run the command this many times in a row (default 1, at most 10; --timeout applies to each run); adds runs, failures, exitCodes.",
    },
    { name: "-- <exe> [args...]", type: "positional", description: "The command, after a bare --." },
  ],
  run: async (context): Promise<ToolOutput> => {
    const [executable, ...args] = context.parsed.rest;
    if (executable === undefined) {
      throw new ToolUsageError("run-summary needs a command after --.", "harnix tool run-summary -- <exe> [args...]");
    }
    const maxLines = positive(context.parsed.options["--max-lines"], 20, 200, "--max-lines");
    const tailLines = positive(context.parsed.options["--tail"], 15, 200, "--tail");
    const seconds = positive(context.parsed.options["--timeout"], 300, 1800, "--timeout");
    const repeat = positive(context.parsed.options["--repeat"], 1, MAX_REPEAT, "--repeat");
    const exitCodes: number[] = [];
    const limits = { cwd: context.cwd, timeoutMs: seconds * 1000, log: true } as const;
    let result = await context.runProcess(executable, args, limits);
    exitCodes.push(result.exitCode);
    // The summary, tail and log describe the first failing run (the last run when none failed), so a flaky command
    // keeps the output you need to diagnose it; `exitCodes` and `failures` cover every run and show it as N/M.
    let shown = result;
    while (exitCodes.length < repeat) {
      result = await context.runProcess(executable, args, limits);
      exitCodes.push(result.exitCode);
      if (shown.exitCode === 0) shown = result;
    }
    const firstFailure = exitCodes.find((code) => code !== 0);
    const safe = redactText(shown.output).text;
    const lines = safe.split(/\r?\n/u);
    const problems = lines.filter(isProblem).map((line) => line.trim().slice(0, 300));
    const output: ToolOutput = {
      ok: firstFailure === undefined,
      exitCode: firstFailure ?? 0,
      durationMs: shown.durationMs,
      timedOut: shown.timedOut,
      problemLines: problems.slice(0, maxLines),
      problemCount: problems.length,
      tail: lines.slice(-tailLines).map((line) => line.slice(0, 300)),
    };
    if (shown.output.length >= MAX_LOG_OUTPUT) output.outputCut = true;
    if (repeat > 1) {
      output.runs = repeat;
      output.failures = exitCodes.filter((code) => code !== 0).length;
      output.exitCodes = exitCodes;
    }
    if (existsSync(join(context.cwd, ".harnix", "config.yaml"))) {
      await atomicWriteFile(join(context.cwd, TOOL_LOG_PATH), `${safe}\n`);
      output.logPath = TOOL_LOG_PATH;
    }
    return output;
  },
};
