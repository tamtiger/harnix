import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { intOption } from "src/core/tools/int-option.js";
import {
  createCopy,
  linkDirectory,
  removeStaleCopies,
  removeTree,
  type CopySource,
  type WorkingCopy,
} from "src/core/tools/prove/copy.js";
import {
  applyMutation,
  revertMutation,
  SWAP_SHAPE,
  swapMutations,
  type Mutation,
} from "src/core/tools/prove/mutations.js";
import { redactText } from "src/core/tools/redact.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { requireInitializedProject } from "src/utils/project-discovery.js";
import type { ToolProcessResult } from "src/utils/tool-process.js";

const TOTAL_BUDGET_MS = 28 * 60 * 1000;
const USAGE = "harnix tool prove-test --revert <file> -- <test command>";
const NOT_CAUGHT_HINT =
  "The test stayed green with the fault in place. Either it does not check this behavior, or it loads the code from outside the copy (an editable install, a workspace package linked in node_modules, an absolute path, a stale build).";

const tailOf = (output: string): string[] => redactText(output).text.trimEnd().split(/\r?\n/u).slice(-15);

async function findSource(context: ToolContext): Promise<CopySource> {
  let project: string;
  try {
    project = await requireInitializedProject(context.cwd);
  } catch {
    throw new ToolUsageError(
      "prove-test keeps its copy below .harnix/tmp, so it needs an initialized project.",
      "run it inside a project that has .harnix/config.yaml",
    );
  }
  const top = await context.runProcess("git", ["rev-parse", "--show-cdup"], { cwd: context.cwd });
  if (top.exitCode !== 0)
    throw new ToolUsageError(
      "prove-test needs a Git repository.",
      "run it inside the repository of the code under test",
    );
  return { base: resolve(context.cwd, top.output.trim()), cwd: context.cwd, harnixRoot: join(project, ".harnix") };
}

/** An absolute path into the working tree would test the original, and report a fault as missed. */
function assertRelativeCommand(base: string, words: readonly string[]): void {
  const plain = (text: string): string => text.replaceAll("\\", "/").toLowerCase();
  if (words.some((word) => plain(word).includes(`${plain(base)}/`)))
    throw new ToolUsageError(
      "The command names an absolute path into the working directory, so it would not test the copy.",
      "use paths relative to the current directory",
    );
}

async function readMutations(context: ToolContext, source: CopySource, copy: WorkingCopy): Promise<Mutation[]> {
  const { options, lists } = context.parsed;
  const revert = lists?.["--revert"] ?? [];
  const swap = options["--swap"];
  const mutations = revert.length === 0 ? [] : [await revertMutation(context, source, copy, revert)];
  if (typeof swap === "string") {
    const text =
      swap === "-"
        ? await context.readStdin()
        : await readFile(resolveInsideCwd(context.cwd, swap), "utf8").catch(() => {
            throw new ToolUsageError(`--swap file not found: ${swap}.`, "pass a JSON file, or - to read a pipe");
          });
    mutations.push(...(await swapMutations(source, copy, text)));
  }
  return mutations;
}

interface FaultResult {
  name: string;
  /** null when the run did not end, which proves nothing. */
  caught: boolean | null;
  [detail: string]: unknown;
}

type Runner = () => Promise<ToolProcessResult | undefined>;

/** The exit code of a process that a signal ended (see `runCheckProcess`), such as one that ran out of memory. */
const KILLED = 124;

async function runMutations(copy: WorkingCopy, mutations: readonly Mutation[], run: Runner): Promise<FaultResult[]> {
  const results: FaultResult[] = [];
  for (const mutation of mutations) {
    const restore = await applyMutation(copy, mutation);
    const result = await run();
    await restore();
    if (result === undefined) {
      results.push({ name: mutation.name, caught: null, reason: "time-budget" });
      continue;
    }
    // A run that never ended is neither red nor green, so it proves nothing about the test.
    const unfinished = result.timedOut ? "timeout" : result.exitCode === KILLED ? "killed" : undefined;
    const caught = unfinished === undefined ? result.exitCode !== 0 : null;
    results.push({
      name: mutation.name,
      caught,
      ...(unfinished === undefined ? {} : { reason: unfinished }),
      ...(caught === false ? { hint: NOT_CAUGHT_HINT } : {}),
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      tail: tailOf(result.output),
    });
  }
  return results;
}

async function prove(context: ToolContext, source: CopySource, copy: WorkingCopy): Promise<ToolOutput> {
  const [executable = "", ...args] = context.parsed.rest;
  const timeoutMs = intOption(context.parsed.options["--timeout"], "--timeout", 1, 1800, 600) * 1000;
  for (const directory of context.parsed.lists?.["--link"] ?? []) await linkDirectory(copy, source, directory);
  const mutations = await readMutations(context, source, copy);
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const run: Runner = async () => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return undefined;
    return await context.runProcess(executable, args, {
      cwd: copy.cwd,
      timeoutMs: Math.min(timeoutMs, remaining),
      env: { PWD: copy.cwd },
    });
  };
  const copied = {
    files: copy.files,
    ...(copy.notCopied.length > 0 ? { notCopied: copy.notCopied.slice(0, 20) } : {}),
  };
  const first = await run();
  const baseline = { exitCode: first?.exitCode ?? 1, durationMs: first?.durationMs ?? 0 };
  if (first === undefined || first.exitCode !== 0)
    return {
      ok: false,
      exitCode: 1,
      reason: first?.timedOut === true ? "baseline-timeout" : "baseline-red",
      hint: "The command fails on an unchanged copy, so nothing was proved. A missing dependency directory needs --link (for example --link node_modules).",
      baseline,
      tail: tailOf(first?.output ?? ""),
      ...copied,
    };
  const results = await runMutations(copy, mutations, run);
  const ok = results.every((result) => result.caught === true);
  return { ok, exitCode: ok ? 0 : 1, baseline, results: results, ...copied };
}

/** Runs a test command against a copy that holds a deliberate fault and says whether the test noticed. */
export const PROVE_TEST_TOOL: ToolDefinition = {
  name: "prove-test",
  kind: "builtin",
  summary:
    "Proves a test catches a fault: runs it in a temporary copy with your fix reverted or a line swapped, and never touches the working tree.",
  requires: [],
  exitFromOutput: true,
  details: {
    example:
      "harnix tool prove-test --revert src/price.ts --link node_modules -- pnpm exec vitest run test/price.test.ts",
    format: `--revert puts the named files back to HEAD together (repeat it for a fix in several files). --swap reads ${SWAP_SHAPE}, from a file or from a pipe with -; each change runs on its own and its text must occur exactly once. The copy holds what Git tracks plus new files, not ignored ones: name an ignored dependency directory with --link (repeatable; the command can write into it). The command runs first on the unchanged copy. Read tail: a fault that only breaks compiling does not show that the test checks behavior.`,
    exitCodes:
      "0 every fault was caught; 1 a fault was missed (caught: false), a run did not end (caught: null) or the unchanged copy already fails (reason baseline-red or baseline-timeout); 2 usage error, nothing was run.",
  },
  timeoutMs: 30 * 60 * 1000,
  args: [
    {
      name: "--revert",
      type: "string",
      repeatable: true,
      description: "A changed file to put back to its content at HEAD; repeatable, all are reverted together.",
    },
    { name: "--swap", type: "string", description: "JSON file with text changes to try one by one (- reads stdin)." },
    {
      name: "--link",
      type: "string",
      repeatable: true,
      description: "An ignored directory the command needs, such as node_modules; repeatable.",
    },
    { name: "--timeout", type: "string", description: "Seconds allowed for each run (default 600, at most 1800)." },
    { name: "-- <exe> [args...]", type: "positional", description: "The test command, with relative paths." },
  ],
  run: async (context): Promise<ToolOutput> => {
    const { rest, lists, options } = context.parsed;
    if (rest[0] === undefined) throw new ToolUsageError("prove-test needs a test command after --.", USAGE);
    if ((lists?.["--revert"] ?? []).length === 0 && options["--swap"] === undefined)
      throw new ToolUsageError("prove-test needs a fault to try: --revert <file> or --swap <json>.", USAGE);
    const source = await findSource(context);
    assertRelativeCommand(source.base, rest);
    await removeStaleCopies(source.harnixRoot);
    const copy = await createCopy(context, source);
    try {
      return await prove(context, source, copy);
    } finally {
      // A copy that cannot be deleted now (a file still open) is removed by the next run.
      await removeTree(copy.root).catch(() => undefined);
    }
  },
};
