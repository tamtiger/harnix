import { parsePorcelainV2 } from "src/core/tasks/code-impact.js";
import { runGit } from "src/utils/git.js";
import { gitSkipReason, type GitSkipReason } from "./git-skip-reason.js";

/** Runs `git <args>` in a directory and resolves with stdout; rejects on a failure. */
export type SecretScanGitRunner = (cwd: string, args: readonly string[]) => Promise<string>;

const GIT_TIMEOUT_MS = 2000;
const PREFIX_ARGS = ["--no-optional-locks", "rev-parse", "--show-prefix"] as const;
const STATUS_ARGS = ["--no-optional-locks", "status", "--porcelain=v2", "--untracked-files=all", "-z"] as const;

/** The real Git runner (a two second timeout); the advisories that read Git history share it. */
export const defaultGitRunner: SecretScanGitRunner = (cwd, args) => runGit(cwd, args, GIT_TIMEOUT_MS);

/** The changed paths, or why Git could not say (`no-git` also for a project below the repository root). */
export type ChangedPathsResult = { paths: Set<string> } | { skip: GitSkipReason };

/**
 * The repository-relative paths that differ from HEAD (modified, staged and untracked), so the secret scan can skip
 * files the task never touched, or the reason Git could not answer.
 */
export async function readChangedPaths(
  root: string,
  run: SecretScanGitRunner = defaultGitRunner,
): Promise<ChangedPathsResult> {
  // allSettled, not all: a failed command must not return while its sibling still holds the directory as its cwd.
  let settled: [PromiseSettledResult<string>, PromiseSettledResult<string>];
  try {
    settled = await Promise.allSettled([run(root, PREFIX_ARGS), run(root, STATUS_ARGS)]);
  } catch (error) {
    return { skip: gitSkipReason(error) };
  }
  const [prefix, status] = settled;
  if (prefix.status === "rejected") return { skip: gitSkipReason(prefix.reason) };
  if (status.status === "rejected") return { skip: gitSkipReason(status.reason) };
  if (prefix.value.trim() !== "") return { skip: "no-git" };
  try {
    return { paths: new Set(parsePorcelainV2(status.value).keys()) };
  } catch (error) {
    return { skip: gitSkipReason(error) };
  }
}

/**
 * The repository-relative paths that differ from HEAD. Undefined when Git cannot answer (no repository, a project
 * below the repository root, a failure), in which case the caller scans every file as before.
 */
export async function changedPaths(
  root: string,
  run: SecretScanGitRunner = defaultGitRunner,
): Promise<Set<string> | undefined> {
  const result = await readChangedPaths(root, run);
  return "paths" in result ? result.paths : undefined;
}
