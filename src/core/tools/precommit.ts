import { resolve } from "node:path";

import { CONFLICT_START, PLACEHOLDER_VALUE, SECRET_RULES } from "src/core/tools/precommit-rules.js";
import { lockfileFindings, manifestFindings } from "src/core/tools/lockfile-sources.js";
import { inspectTextFile, type SkipReason, type TextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { isWaivedFile, isWaivedLine } from "src/core/workflow/secret-waiver.js";
import { MAX_TOOL_OUTPUT } from "src/utils/tool-process.js";

const MAX_FILES = 500;
/** Larger than the shared text limit, because lockfiles of a normal repository exceed 1 MiB. */
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_FINDINGS = 50;

interface Finding {
  file: string;
  line: number;
  rule: string;
}

function secretRule(line: string): string | undefined {
  if (line.length > 2000) return undefined;
  return SECRET_RULES.find((rule) => {
    const match = rule.pattern.exec(line);
    return match !== null && !(rule.name === "credential-assignment" && PLACEHOLDER_VALUE.test(match[0]));
  })?.name;
}

interface Targets {
  /** The directory the paths are relative to. */
  base: string;
  paths: string[];
  /** Given by the caller, so a path that is not a file is a mistake to report, not a file to skip. */
  explicit: boolean;
  /** Some staged names did not fit in the listing, so the result can never be clean. */
  partial: boolean;
}

interface Skipped {
  file: string;
  reason: SkipReason | "over-file-limit" | "outside-repository" | "not-listed";
}

/** A binary file or a submodule folder cannot hold what the steps look for; any other unread file is not known clean. */
const HARMLESS: ReadonlySet<string> = new Set(["binary", "directory"]);

async function gitOutput(context: ToolContext, args: readonly string[]): Promise<string> {
  const result = await context.runProcess("git", args, {
    cwd: context.cwd,
    timeoutMs: 15_000,
    outputLimit: MAX_TOOL_OUTPUT,
  });
  if (result.exitCode !== 0)
    throw new ToolUsageError(
      "No path given and the staged files could not be read.",
      "harnix tool precommit <path...>",
    );
  return result.output;
}

/** The files to read: the given paths, or the staged files, which Git names from the repository root (`-z`: unquoted). */
async function targets(context: ToolContext): Promise<Targets> {
  const given = context.parsed.positionals;
  if (given.length > 0) return { base: context.cwd, paths: given, explicit: true, partial: false };
  const up = (await gitOutput(context, ["rev-parse", "--show-cdup"])).trim();
  const staged = await gitOutput(context, ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]);
  // The runner keeps only the tail of a long output: names are missing, and the first one left may be half a name.
  const partial = staged.length >= MAX_TOOL_OUTPUT;
  const names = staged.split("\0").slice(partial ? 1 : 0);
  return { base: resolve(context.cwd, up), paths: names.filter((path) => path !== ""), explicit: false, partial };
}

function read(from: Targets, path: string): TextFile | Skipped["reason"] {
  if (from.explicit) {
    const file = inspectTextFile(from.base, path, MAX_BYTES);
    if (file === "missing" || file === "directory")
      throw new ToolUsageError(
        file === "missing" ? `File not found: ${path}` : `Not a file: ${path}`,
        "harnix tool precommit <path...> takes files; with no path it reads the staged files.",
      );
    return file;
  }
  try {
    return inspectTextFile(from.base, path, MAX_BYTES);
  } catch (error: unknown) {
    if (error instanceof ToolUsageError) return "outside-repository";
    throw error;
  }
}

interface Scan {
  steps: Record<string, Finding[]>;
  skipped: Skipped[];
  files: number;
  /** Secret-shaped lines a waiver comment covers: not a finding, but never hidden either. */
  waived: number;
}

function scan(from: Targets): Scan {
  const steps: Record<string, Finding[]> = { "conflict-markers": [], secrets: [], "lockfile-sources": [] };
  const skipped: Skipped[] = from.partial ? [{ file: "(staged files not listed)", reason: "not-listed" }] : [];
  for (const file of from.paths.slice(MAX_FILES)) skipped.push({ file, reason: "over-file-limit" });
  let files = 0;
  let waived = 0;
  for (const path of from.paths.slice(0, MAX_FILES)) {
    const file = read(from, path);
    if (typeof file === "string") {
      skipped.push({ file: path, reason: file });
      continue;
    }
    files += 1;
    const fileWaived = isWaivedFile(file.text);
    file.text.split(/\r?\n/u).forEach((line, index) => {
      if (CONFLICT_START.test(line))
        steps["conflict-markers"]!.push({ file: file.name, line: index + 1, rule: "conflict-marker" });
      const rule = secretRule(line);
      if (rule !== undefined && (fileWaived || isWaivedLine(line))) waived += 1;
      else if (rule !== undefined) steps.secrets!.push({ file: file.name, line: index + 1, rule });
    });
    const base = file.name.split("/").pop() ?? "";
    const sources =
      base === "pnpm-lock.yaml"
        ? lockfileFindings(file.text)
        : base === "package.json"
          ? manifestFindings(file.text)
          : [];
    for (const found of sources) steps["lockfile-sources"]!.push({ file: file.name, ...found });
  }
  return { steps, skipped, files, waived };
}

export const PRECOMMIT_TOOL: ToolDefinition = {
  name: "precommit",
  kind: "builtin",
  summary: "Read-only pre-commit checks: merge-conflict markers, secret patterns and non-registry lockfile sources.",
  details: {
    example: "harnix tool precommit",
    format:
      "A deliberate secret-shaped value is accepted with a harnix-ignore-secret comment on its line, or a harnix-secret-waiver: comment for the whole file; waived counts them.",
  },
  requires: [],
  args: [{ name: "<path...>", type: "positional", description: "Files to check; default: the staged files." }],
  run: async (context): Promise<ToolOutput> => {
    const { steps, skipped, files, waived } = scan(await targets(context));
    const report = Object.entries(steps).map(([name, findings]) => ({
      name,
      ok: findings.length === 0,
      count: findings.length,
      ...(name === "secrets" && waived > 0 ? { waived } : {}),
      findings: findings.slice(0, MAX_FINDINGS),
    }));
    // What blocks comes first, so the bounded list never hides it behind harmless entries.
    const unread = skipped.filter((entry) => !HARMLESS.has(entry.reason));
    const listed = [...unread, ...skipped.filter((entry) => HARMLESS.has(entry.reason))];
    return {
      ok: unread.length === 0 && report.every((step) => step.ok),
      files,
      ...(skipped.length === 0 ? {} : { skipped: listed.slice(0, MAX_FINDINGS), skippedCount: skipped.length }),
      steps: report,
    };
  },
};
