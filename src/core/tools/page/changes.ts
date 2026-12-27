import { resolve } from "node:path";

import {
  groupOf,
  GROUPS,
  MAX_DIFF_FILES,
  parseGitDiff,
  unreadDiff,
  untrackedDiff,
  type FileDiff,
} from "src/core/tools/page/diff.js";
import type { PageMask } from "src/core/tools/page/mask.js";
import { inspectTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext } from "src/core/tools/types.js";
import { safeGitArgs } from "src/utils/git.js";
import { MAX_WHOLE_OUTPUT } from "src/utils/tool-process.js";

/** No external diff, no text conversion: a repository can name programs for both. */
const DIFF = [
  "diff",
  "--no-ext-diff",
  "--no-textconv",
  "--no-color",
  "--find-renames",
  "--no-relative",
  "--submodule=short",
];
const PREFIXES = ["--src-prefix=a/", "--dst-prefix=b/"];

export interface Changes {
  /** In reading order: what can break data or a build first. */
  files: FileDiff[];
}

async function git(context: ToolContext, cwd: string, args: readonly string[]): Promise<string | undefined> {
  const result = await context.runProcess("git", safeGitArgs(["-c", "core.quotePath=false", ...args]), {
    cwd,
    whole: true,
    env: { GIT_OPTIONAL_LOCKS: "0" },
  });
  return result.exitCode === 0 ? result.output : undefined;
}

const names = (listing: string | undefined): string[] => (listing ?? "").split("\0").filter((path) => path !== "");

const unreadable = (): ToolUsageError =>
  new ToolUsageError("Git could not read the changes.", "check that git status works here");

/** Where the two sides parted: from the tip of `main`, the later work of others would show as deleted. */
async function startOf(context: ToolContext, top: string, commit: string): Promise<string> {
  return (await git(context, top, ["merge-base", commit, "HEAD"]))?.trim() || commit;
}

async function readTracked(context: ToolContext, top: string, commit: string, mask: PageMask): Promise<FileDiff[]> {
  const diff = await git(context, top, [...DIFF, ...PREFIXES, commit, "--"]);
  if (diff === undefined) throw unreadable();
  const tracked = parseGitDiff(diff, mask);
  // The runner keeps the end of an output over its limit: name the files that fell out, and drop a half-read first one.
  if (diff.length >= MAX_WHOLE_OUTPUT) {
    const shown = new Set(tracked.map((file) => file.path));
    for (const path of names(await git(context, top, [...DIFF, "--name-only", "-z", commit, "--"])))
      if (!shown.has(path)) tracked.push(unreadDiff(path, "modified", "not-read"));
  }
  return tracked;
}

/** What changed since `base`, new files included; `undefined` outside a Git repository. */
export async function readChanges(context: ToolContext, base: string, mask: PageMask): Promise<Changes | undefined> {
  const up = await git(context, context.cwd, ["rev-parse", "--show-cdup"]);
  if (up === undefined) return undefined;
  const top = resolve(context.cwd, up.trim());
  const commit = await git(context, top, ["rev-parse", "--verify", "--quiet", "--end-of-options", `${base}^{commit}`]);
  // A repository without a commit has no HEAD: everything in it is new, staged files included.
  const unborn = commit === undefined && base === "HEAD";
  if (commit === undefined && !unborn)
    throw new ToolUsageError(`--base is not a commit of this repository: ${base}.`, "pass a branch, a tag or a commit");
  const [tracked, added] = await Promise.all([
    commit === undefined ? [] : readTracked(context, top, await startOf(context, top, commit.trim()), mask),
    git(context, top, ["ls-files", ...(unborn ? ["--cached"] : []), "--others", "--exclude-standard", "-z"]),
  ]);
  if (added === undefined) throw unreadable();
  const order = new Map(GROUPS.map((group, index) => [group.id, index]));
  const entries = [
    ...tracked.map((file) => ({ path: file.path, read: () => file })),
    ...names(added).map((path) => ({ path, read: () => readUntracked(top, path, mask) })),
  ].sort((a, b) => order.get(groupOf(a.path))! - order.get(groupOf(b.path))!);
  return {
    files: entries.map((entry, index) =>
      index < MAX_DIFF_FILES ? entry.read() : unreadDiff(entry.path, "modified", "file-limit"),
    ),
  };
}

function readUntracked(top: string, path: string, mask: PageMask): FileDiff {
  try {
    const file = inspectTextFile(top, path);
    if (typeof file !== "string") return untrackedDiff(path, file.text, mask);
    return unreadDiff(
      path,
      "added",
      file === "binary" ? "binary" : file === "too-large" ? "diff-too-large" : "not-read",
    );
  } catch {
    // A link that leaves the repository is named, never followed.
    return unreadDiff(path, "added", "not-read");
  }
}
