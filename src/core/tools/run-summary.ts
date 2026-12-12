import { existsSync } from "node:fs";
import { join } from "node:path";

import { redactText } from "src/core/tools/redact.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";

const PROBLEM_LINE = /\b(?:error|errors|fail|failed|failure|exception|fatal|panic|traceback|npm err)\b/iu;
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
  args: [
    { name: "--max-lines", type: "string", description: "Problem lines to keep (default 20, at most 200)." },
    { name: "--tail", type: "string", description: "Lines of output tail to keep (default 15, at most 200)." },
    {
      name: "--timeout",
      type: "string",
      description: "Seconds before the command is ended (default 300, at most 1800).",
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
    const result = await context.runProcess(executable, args, { cwd: context.cwd, timeoutMs: seconds * 1000 });
    const safe = redactText(result.output).text;
    const lines = safe.split(/\r?\n/u);
    const problems = lines.filter((line) => PROBLEM_LINE.test(line)).map((line) => line.trim().slice(0, 300));
    const output: ToolOutput = {
      ok: result.exitCode === 0,
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      timedOut: result.timedOut,
      problemLines: problems.slice(0, maxLines),
      problemCount: problems.length,
      tail: lines.slice(-tailLines).map((line) => line.slice(0, 300)),
    };
    if (existsSync(join(context.cwd, ".harnix", "config.yaml"))) {
      await atomicWriteFile(join(context.cwd, TOOL_LOG_PATH), `${safe}\n`);
      output.logPath = TOOL_LOG_PATH;
    }
    return output;
  },
};
