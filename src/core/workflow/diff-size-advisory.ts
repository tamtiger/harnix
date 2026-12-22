import { readFile, stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

import { gitSkippedAdvisory, gitSkipReason } from "./git-skip-reason.js";
import { defaultGitRunner, type SecretScanGitRunner } from "./secret-scan-changes.js";

const MAX_LINES = 400;
const MAX_FILES = 8;
const MAX_FILE_LINES = 200;
/** Untracked files are read to count their lines; more than this many, or a larger file, is not worth reading. */
const MAX_UNTRACKED_FILES = 200;
const MAX_UNTRACKED_BYTES = 1_048_576;

const NUMSTAT_ROW = /^(\d+|-)\t(\d+|-)\t(.+)$/u;
const NUMSTAT_ARGS = ["--no-optional-locks", "diff", "--numstat", "--ignore-all-space", "HEAD"] as const;
const NAMES_ARGS = ["--no-optional-locks", "diff", "--name-only", "-z", "HEAD"] as const;
const UNTRACKED_ARGS = ["--no-optional-locks", "ls-files", "--others", "--exclude-standard", "-z"] as const;

const isHarnixPath = (path: string): boolean => path === ".harnix" || path.startsWith(".harnix/");

/** Changed lines per tracked path from `git diff --numstat`; rows of another shape and binary rows count no lines. */
function trackedLines(output: string): Map<string, number> {
  const lines = new Map<string, number>();
  for (const row of output.split("\n")) {
    const match = NUMSTAT_ROW.exec(row.trim());
    if (match === null) continue;
    const path = match[3] as string;
    if (isHarnixPath(path)) continue;
    lines.set(
      path,
      (lines.get(path) ?? 0) + Number(match[1] === "-" ? 0 : match[1]) + Number(match[2] === "-" ? 0 : match[2]),
    );
  }
  return lines;
}

/** Lines of an untracked text file; zero for a binary, an oversized or an unreadable one. */
async function untrackedLines(root: string, path: string): Promise<number> {
  if (isAbsolute(path) || path.split("/").includes("..")) return 0;
  try {
    const target = join(root, path);
    if ((await stat(target)).size > MAX_UNTRACKED_BYTES) return 0;
    const text = await readFile(target, "utf8");
    if (text.includes("\0")) return 0;
    return text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  } catch {
    return 0;
  }
}

/**
 * Advisory (never a blocker) when a task enters `verifying/finishing`: the working tree differs from HEAD by more than
 * 400 changed lines, more than 8 files or more than 200 lines in one file, so it is probably too large to review well
 * (the thresholds are fixed). Tracked changes come from `git diff --numstat --ignore-all-space HEAD`, untracked files
 * from `git ls-files --others`; `.harnix/` is left out. When Git is there but fails or times out the advisory says so
 * with a closed reason; without Git it is silent.
 */
export async function diffSizeAdvisories(root: string, git: SecretScanGitRunner = defaultGitRunner): Promise<string[]> {
  let lines: Map<string, number>;
  let untracked: string[];
  try {
    lines = trackedLines(await git(root, NUMSTAT_ARGS));
    untracked = (await git(root, UNTRACKED_ARGS))
      .split("\0")
      .filter((path) => path !== "" && !isHarnixPath(path))
      .slice(0, MAX_UNTRACKED_FILES);
  } catch (error) {
    return gitSkippedAdvisory("diff size", gitSkipReason(error));
  }
  for (const path of untracked) lines.set(path, (lines.get(path) ?? 0) + (await untrackedLines(root, path)));
  const total = [...lines.values()].reduce((sum, count) => sum + count, 0);
  const [largestPath, largest] = [...lines.entries()].reduce<[string, number]>(
    (best, entry) => (entry[1] > best[1] ? entry : best),
    ["", 0],
  );
  if (total <= MAX_LINES && lines.size <= MAX_FILES && largest <= MAX_FILE_LINES) return [];
  const where = largestPath === "" ? "" : ` (largest: ${largestPath}, ${largest} lines)`;
  return [
    `Diff is large: ${total} changed lines in ${lines.size} files${where}; thresholds are ${MAX_LINES} lines, ${MAX_FILES} files and ${MAX_FILE_LINES} lines in one file. Consider splitting the change or recording why it stays together.`,
  ];
}

/**
 * Advisory at `verifying/finishing` naming the read-only pre-commit tool while files outside `.harnix/` differ from
 * HEAD. Silent without changes or without Git (the diff size advisory already says why Git could not be read).
 */
export async function precommitAdvisories(
  root: string,
  git: SecretScanGitRunner = defaultGitRunner,
): Promise<string[]> {
  let changed: string[];
  try {
    const tracked = (await git(root, NAMES_ARGS)).split("\0");
    const untracked = (await git(root, UNTRACKED_ARGS)).split("\0");
    changed = [...tracked, ...untracked]
      .map((path) => path.trim())
      .filter((path) => path !== "" && !isHarnixPath(path));
  } catch {
    return [];
  }
  if (changed.length === 0) return [];
  return [
    `${new Set(changed).size} changed file(s) outside .harnix/: check them for conflict markers and secrets with \`harnix tool precommit <path...>\` before committing.`,
  ];
}
