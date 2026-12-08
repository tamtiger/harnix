import { readdir, readFile } from "node:fs/promises";

import { readLearnedRules } from "src/core/journal/learned-spec.js";
import { parseGitHistory, suggestRules, type RuleSuggestions } from "src/core/journal/rule-suggestions.js";
import { gitSkipReason, type GitSkipReason } from "src/core/workflow/git-skip-reason.js";
import { defaultGitRunner, type SecretScanGitRunner } from "src/core/workflow/secret-scan-changes.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

export const MAX_HISTORY_COMMITS = 300;
export const HISTORY_DAYS = 90;
const MAX_GUIDE_FILES = 40;
const MAX_GUIDE_CHARACTERS = 200_000;

const LOG_ARGS = [
  "--no-optional-locks",
  "-c",
  "core.quotepath=off",
  "log",
  `-n${MAX_HISTORY_COMMITS}`,
  `--since=${HISTORY_DAYS}.days.ago`,
  "--no-merges",
  "--name-only",
  "--date=short",
  "--pretty=format:%x1e%ad%x1f%s",
] as const;

export type RuleSuggestionReport = RuleSuggestions & {
  /** How many commits were read. */
  scanned: number;
  /** Why the list is empty when Git could not answer: a closed vocabulary, never a message. */
  skipped?: GitSkipReason;
  hint?: string;
};

/** The text of the guides, so an area a guide already names is not suggested again; unreadable files are skipped. */
async function guideText(root: string): Promise<string> {
  try {
    const dir = await resolveSafeHarnixPath(root, "spec/guides");
    const names = (await readdir(dir)).filter((name) => name.toLowerCase().endsWith(".md")).slice(0, MAX_GUIDE_FILES);
    const parts: string[] = [];
    for (const name of names)
      parts.push(await readFile(await resolveSafeHarnixPath(root, `spec/guides/${name}`), "utf8"));
    return parts.join("\n").slice(0, MAX_GUIDE_CHARACTERS);
  } catch {
    return "";
  }
}

/**
 * Read-only: the newest {@link MAX_HISTORY_COMMITS} commits of the last {@link HISTORY_DAYS} days become at most five
 * draft rules and five coupling hints (the git runner is injected). Nothing is written; without Git, or when Git fails
 * or times out, the lists are empty and `skipped` names why.
 */
export async function suggestRulesForProject(
  root: string,
  git: SecretScanGitRunner = defaultGitRunner,
): Promise<RuleSuggestionReport> {
  let output: string;
  try {
    output = await git(root, LOG_ARGS);
  } catch (error) {
    return { scanned: 0, rules: [], coupling: [], skipped: gitSkipReason(error) };
  }
  const commits = parseGitHistory(output);
  const learned = (await readLearnedRules(root)).map((rule) => rule.statement).join("\n");
  const found = suggestRules(commits, `${learned}\n${await guideText(root)}`);
  const empty = found.rules.length === 0 && found.coupling.length === 0;
  return {
    scanned: commits.length,
    ...found,
    ...(empty ? {} : { hint: "Drafts only: reword one and record it as a task decision so capture can promote it." }),
  };
}
