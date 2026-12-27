import { parseGitStatusV2, type GitRunner } from "src/core/workspace/git-status.js";

/** A number that could not be read is `unknown`, never 0: zero would claim that nothing is left. */
export type Known = number | "unknown";

export interface GitLeftovers {
  /** Changed, staged and untracked files. */
  uncommittedFiles: Known;
  /** Commits the upstream does not have; `unknown` without an upstream. */
  unpushedCommits: Known;
  stashes: Known;
}

const STATUS = ["status", "--porcelain=v2", "--branch", "--untracked-files=all", "-z"] as const;
const STASHES = ["stash", "list", "--format=%H"] as const;

/** Local, read-only Git numbers; nothing is fetched, so the upstream is as of the last fetch. */
export async function readGitLeftovers(root: string, run: GitRunner): Promise<GitLeftovers> {
  const [status, stashes] = await Promise.all([
    run(root, STATUS).catch(() => undefined),
    run(root, STASHES).catch(() => undefined),
  ]);
  const parsed = status === undefined ? undefined : parseGitStatusV2(status);
  return {
    uncommittedFiles: parsed?.dirty ?? "unknown",
    unpushedCommits: parsed?.ahead ?? "unknown",
    stashes: stashes === undefined ? "unknown" : stashes.split("\n").filter((line) => line.trim() !== "").length,
  };
}
