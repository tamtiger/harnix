/** Why an advisory that reads Git could not run: a closed vocabulary, never a free-form message. */
export type GitSkipReason = "git-timeout" | "git-failed" | "no-git";

const NO_GIT = /not a git repository|git was not found on path/iu;

interface ProcessFailure {
  killed?: unknown;
  signal?: unknown;
  code?: unknown;
  stderr?: unknown;
  message?: unknown;
}

/**
 * Sorts a failed Git call: a timeout (the process was killed or timed out), no Git at all (no repository, no `git`
 * executable), or any other failure. Only the first two are expected states of a project; `no-git` stays silent.
 */
export function gitSkipReason(error: unknown): GitSkipReason {
  if (typeof error !== "object" || error === null) return "git-failed";
  const failure = error as ProcessFailure;
  if (failure.killed === true || typeof failure.signal === "string" || failure.code === "ETIMEDOUT")
    return "git-timeout";
  if (failure.code === "ENOENT") return "no-git";
  const text = `${typeof failure.message === "string" ? failure.message : ""} ${typeof failure.stderr === "string" ? failure.stderr : ""}`;
  return NO_GIT.test(text) ? "no-git" : "git-failed";
}

/** The one advisory line for a check that could not run, or nothing when there is no Git to blame. */
export function gitSkippedAdvisory(what: string, reason: GitSkipReason): string[] {
  if (reason === "no-git") return [];
  return [`Advisory skipped (${what}): ${reason}. Git did not answer, so this check says nothing.`];
}
