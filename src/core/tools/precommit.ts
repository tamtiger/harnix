import { CONFLICT_START, PLACEHOLDER_VALUE, SECRET_RULES } from "src/core/tools/precommit-rules.js";
import { lockfileFindings, manifestFindings } from "src/core/tools/lockfile-sources.js";
import { readTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const MAX_FILES = 500;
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

/** The files to read: the given paths, or the staged files from `git diff --cached` through the tool process runner. */
async function targets(context: ToolContext): Promise<string[]> {
  if (context.parsed.positionals.length > 0) return context.parsed.positionals;
  const result = await context.runProcess("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
    cwd: context.cwd,
    timeoutMs: 15_000,
  });
  if (result.exitCode !== 0) {
    throw new ToolUsageError(
      "No path given and the staged files could not be read.",
      "harnix tool precommit <path...>",
    );
  }
  return result.output.split(/\r?\n/u).filter((line) => line.trim() !== "");
}

function scan(context: ToolContext, paths: readonly string[]): Record<string, Finding[]> {
  const steps: Record<string, Finding[]> = { "conflict-markers": [], secrets: [], "lockfile-sources": [] };
  for (const path of paths.slice(0, MAX_FILES)) {
    const file = readTextFile(context.cwd, path);
    if (file === undefined) continue;
    file.text.split(/\r?\n/u).forEach((line, index) => {
      if (CONFLICT_START.test(line))
        steps["conflict-markers"]!.push({ file: file.name, line: index + 1, rule: "conflict-marker" });
      const rule = secretRule(line);
      if (rule !== undefined) steps.secrets!.push({ file: file.name, line: index + 1, rule });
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
  return steps;
}

export const PRECOMMIT_TOOL: ToolDefinition = {
  name: "precommit",
  kind: "builtin",
  summary: "Read-only pre-commit checks: merge-conflict markers, secret patterns and non-registry lockfile sources.",
  requires: [],
  args: [{ name: "<path...>", type: "positional", description: "Files to check; default: the staged files." }],
  run: async (context): Promise<ToolOutput> => {
    const paths = await targets(context);
    const steps = scan(context, paths);
    const report = Object.entries(steps).map(([name, findings]) => ({
      name,
      ok: findings.length === 0,
      count: findings.length,
      findings: findings.slice(0, MAX_FINDINGS),
    }));
    return { ok: report.every((step) => step.ok), files: Math.min(paths.length, MAX_FILES), steps: report };
  },
};
