import { lstatSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { scanSkillContent } from "src/core/doctor/skill-content-rules.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { readTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { compareCodeUnits } from "src/utils/order.js";

const MAX_FILES = 200;
const MAX_DEPTH = 5;
const MAX_FINDINGS = 100;
const MAX_BYTES = 256 * 1024;
const NOTE = "Static scan of a few known patterns: heuristic only, a clean result does not prove a file is safe.";

interface Budget {
  left: number;
  /** A limit cut the scan (file count or depth): the result is not a full pass. */
  truncated: boolean;
  /** Links and folders that could not be listed: counted, never followed. */
  skipped: number;
}

/** Markdown files below `directory`, in a stable order, skipping links and stopping at the file and depth limits. */
function markdownBelow(directory: string, depth: number, budget: Budget): string[] {
  const found: string[] = [];
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => compareCodeUnits(a.name, b.name));
  } catch {
    budget.skipped += 1;
    return found;
  }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      budget.skipped += 1;
      continue;
    }
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (depth < MAX_DEPTH) found.push(...markdownBelow(path, depth + 1, budget));
      else budget.truncated = true;
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      if (budget.left <= 0) {
        budget.truncated = true;
        break;
      }
      budget.left -= 1;
      found.push(path);
    }
  }
  return found;
}

export const SKILL_SCAN_TOOL: ToolDefinition = {
  name: "skill-scan",
  kind: "builtin",
  summary:
    "Scans skill, rule and steering Markdown for hidden characters, instruction overrides, download-to-shell and credential reads; names the file and the rule, never the text.",
  details: { example: "harnix tool skill-scan .claude/skills" },
  requires: [],
  args: [{ name: "<path...>", type: "positional", required: true, description: "Markdown files or folders to scan." }],
  run: (context): Promise<ToolOutput> => {
    const budget: Budget = { left: MAX_FILES, truncated: false, skipped: 0 };
    const files: string[] = [];
    for (const input of context.parsed.positionals) {
      const path = resolveInsideCwd(context.cwd, input);
      const stats = lstatSync(path, { throwIfNoEntry: false });
      if (stats === undefined) {
        throw new ToolUsageError(`skill-scan: ${input} does not exist.`, "harnix tool skill-scan <path...>");
      }
      if (stats.isSymbolicLink()) {
        budget.skipped += 1;
        continue;
      }
      if (stats.isDirectory()) files.push(...markdownBelow(path, 0, budget));
      else if (budget.left > 0) {
        budget.left -= 1;
        files.push(path);
      } else budget.truncated = true;
    }
    const findings: { file: string; rules: string[] }[] = [];
    let scanned = 0;
    let skipped = budget.skipped;
    for (const path of files) {
      const text = readTextFile(context.cwd, relative(context.cwd, path), MAX_BYTES);
      if (text === undefined) {
        skipped += 1;
        continue;
      }
      scanned += 1;
      const rules = scanSkillContent(text.text);
      if (rules.length > 0) findings.push({ file: text.name, rules });
    }
    const output: ToolOutput = {
      // A scan that skipped something, hit a limit or read nothing never answers "clean".
      ok: findings.length === 0 && skipped === 0 && !budget.truncated && scanned > 0,
      files: scanned,
      skipped,
      count: findings.length,
      findings: findings.slice(0, MAX_FINDINGS),
      note: NOTE,
    };
    if (budget.truncated) output.truncated = true;
    return Promise.resolve(output);
  },
};
