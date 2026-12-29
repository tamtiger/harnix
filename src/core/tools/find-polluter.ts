import { lstatSync } from "node:fs";

import { intOption } from "src/core/tools/int-option.js";
import { redactText } from "src/core/tools/redact.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const MAX_FILES = 200;
const TOTAL_BUDGET_MS = 25 * 60 * 1000;
const USAGE = "harnix tool find-polluter --check <path> [--timeout <s>] <file...> -- <exe> [args...]";

function pathExists(absolute: string): boolean {
  try {
    lstatSync(absolute);
    return true;
  } catch {
    return false;
  }
}

const tailOf = (output: string): string[] => redactText(output).text.split(/\r?\n/u).slice(-15);

/** Runs each test file alone and reports the first one after which the watched path exists. */
export const FIND_POLLUTER_TOOL: ToolDefinition = {
  name: "find-polluter",
  kind: "builtin",
  summary: "Runs test files one at a time and names the first one that creates a file or directory it should not.",
  requires: [],
  exitFromOutput: true,
  details: {
    example:
      "harnix tool find-polluter --check .tmp-leak tests/a.test.ts tests/b.test.ts tests/c.test.ts -- pnpm exec vitest run",
    format:
      "Each file is appended as the last argument of the command after --, so the command must accept one test file. It stops at the first file after which --check exists and never creates or deletes that path. At most 200 files, all below the working directory; a file starting with - needs ./ in front.",
    exitCodes:
      "0 no file made the path appear; 1 a polluter was found (polluter), or reason already-exists, time-budget, or timedOut; 2 usage error.",
  },
  timeoutMs: 30 * 60 * 1000,
  args: [
    {
      name: "--check",
      type: "string",
      required: true,
      description: "The path (below the working directory) that must not appear.",
    },
    {
      name: "--timeout",
      type: "string",
      description: "Seconds allowed for each test file (default 300, at most 1800).",
    },
    { name: "<file...>", type: "positional", description: "The test files to run, in order (at most 200)." },
    {
      name: "-- <exe> [args...]",
      type: "positional",
      description: "The test command; each file is appended as the last argument.",
    },
  ],
  run: async (context): Promise<ToolOutput> => {
    const [executable, ...args] = context.parsed.rest;
    if (executable === undefined)
      throw new ToolUsageError(
        "find-polluter needs a command after --.",
        `${USAGE} (PowerShell drops a bare --: type it quoted, '--')`,
      );
    const files = context.parsed.positionals;
    if (files.length === 0) throw new ToolUsageError("find-polluter needs <file...> before --.", USAGE);
    if (files.length > MAX_FILES) {
      throw new ToolUsageError(`find-polluter takes at most ${MAX_FILES} test files.`, "split the list into batches");
    }
    const checkOption = context.parsed.options["--check"];
    if (typeof checkOption !== "string") throw new ToolUsageError("find-polluter needs --check <path>.", USAGE);
    const timeoutSeconds = intOption(context.parsed.options["--timeout"], "--timeout", 1, 1800, 300);
    const watched = resolveInsideCwd(context.cwd, checkOption);
    if (watched === resolveInsideCwd(context.cwd, ".")) {
      throw new ToolUsageError(
        "--check must name a path inside the working directory, not the directory itself.",
        USAGE,
      );
    }
    for (const file of files) {
      if (file.startsWith("-")) {
        throw new ToolUsageError(`A test file may not start with "-": ${file}.`, "write it as ./<file>");
      }
      if (!pathExists(resolveInsideCwd(context.cwd, file))) {
        throw new ToolUsageError(`Test file not found: ${file}.`, "check the file names before running");
      }
    }

    const total = files.length;
    if (pathExists(watched)) {
      return { ok: false, exitCode: 1, reason: "already-exists", polluter: null, checked: 0, total };
    }
    const started = Date.now();
    let checked = 0;
    let failedRuns = 0;
    for (const file of files) {
      const remaining = TOTAL_BUDGET_MS - (Date.now() - started);
      if (remaining <= 0) {
        return { ok: false, exitCode: 1, reason: "time-budget", polluter: null, checked, total };
      }
      const result = await context.runProcess(executable, [...args, file], {
        cwd: context.cwd,
        timeoutMs: Math.min(timeoutSeconds * 1000, remaining),
      });
      checked += 1;
      if (result.exitCode !== 0) failedRuns += 1;
      if (result.timedOut) {
        return {
          ok: false,
          exitCode: 1,
          timedOut: true,
          polluter: null,
          file,
          checked,
          total,
          tail: tailOf(result.output),
        };
      }
      if (pathExists(watched)) {
        return {
          ok: false,
          exitCode: 1,
          polluter: file,
          checked,
          total,
          rerun: redactText([executable, ...args, file].join(" ")).text,
          tail: tailOf(result.output),
        };
      }
    }
    return { ok: true, exitCode: 0, polluter: null, checked, total, failedRuns };
  },
};
