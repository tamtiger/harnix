/**
 * `--refs` and `--outline` at another Git ref: files are listed and read from the object store, so the working tree, the
 * index and the map cache stay as they are. The same paths are hidden as when the map reads the working tree.
 */
import { extname } from "node:path";

import { fileKind } from "src/core/repo-map/extract.js";
import { isHiddenPath, outlineContent } from "src/core/repo-map/outline.js";
import { makeResult, assertOutlineOptions } from "src/core/repo-map/outline-helpers.js";
import { assertRefsOptions, lineMatcher, type RepoMapRefsOptions } from "src/core/repo-map/refs.js";
import type { RepoMapRefsResultV1, RepoMapSymbolReferenceV1 } from "src/core/repo-map/refs.js";
import {
  defaultRepoMapLimits,
  type RepoMapOutlineOptions,
  type RepoMapOutlineResultV1,
} from "src/core/repo-map/types.js";
import { gitSkipReason } from "src/core/workflow/git-skip-reason.js";
import { loadHarnixIgnore } from "src/core/stack/harnix-ignore.js";
import { runGit } from "src/utils/git.js";
import { compareCodeUnits } from "src/utils/order.js";

const GIT_TIMEOUT_MS = 10_000;
const TREE_BATCH = 100;

interface TreeEntry {
  readonly type: "file" | "directory" | "other";
  readonly size: number;
}

export interface AtRef {
  readonly ref: string;
  readonly commit: string;
}

const git = (root: string, args: readonly string[]): Promise<string> => runGit(root, args, GIT_TIMEOUT_MS);

/** The commit a ref names, so every later read sees the same tree. */
export async function resolveRef(root: string, ref: string): Promise<AtRef> {
  if (ref === "" || ref.startsWith("-"))
    throw new Error(
      "--ref needs a branch, tag or commit name.\nGợi ý: harnix repo-map --refs <symbol> --ref origin/main.",
    );
  try {
    const commit = (await git(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`])).trim();
    return { ref, commit };
  } catch (error: unknown) {
    const reason = gitSkipReason(error);
    if (reason === "no-git") throw new Error("--ref needs a Git repository.\nGợi ý: run it inside a Git work tree.");
    if (reason === "git-timeout") throw new Error("git did not answer in 10 seconds while reading the ref.");
    throw new Error("Git has no commit for that --ref.\nGợi ý: git fetch it first when it is a remote branch.");
  }
}

/** Entries of the ref for exact paths, keyed by path. */
async function treeEntries(root: string, at: AtRef, paths: readonly string[]): Promise<Map<string, TreeEntry>> {
  const entries = new Map<string, TreeEntry>();
  const listed = await git(root, ["ls-tree", "-l", "-z", at.commit, "--", ...paths]);
  for (const record of listed.split("\0")) {
    const match = /^(\d+) (\w+) \S+ +(\d+|-)\t(.*)$/su.exec(record);
    if (match === null) continue;
    const [, mode, type, size, path] = match;
    const file = type === "blob" && mode !== "120000";
    entries.set(path!, { type: type === "tree" ? "directory" : file ? "file" : "other", size: Number(size) || 0 });
  }
  return entries;
}

const readBlob = (root: string, at: AtRef, path: string): Promise<string> =>
  git(root, ["cat-file", "blob", `${at.commit}:./${path}`]);

/** Code files of the ref that hold the symbol, those under the project directory only, project-relative. */
async function candidatePaths(root: string, at: AtRef, symbol: string): Promise<string[]> {
  let output: string;
  try {
    // Whole words only, so a short symbol does not select every file that merely contains it; `$` has no boundary.
    const word = symbol.includes("$") ? [] : ["-w"];
    output = await git(root, ["grep", "-l", "-z", "-I", "-F", ...word, "-e", symbol, at.commit, "--", "."]);
  } catch (error: unknown) {
    // Exit code 1 is how git grep says that nothing matched.
    if ((error as { code?: unknown }).code === 1) return [];
    const cause = gitSkipReason(error) === "git-timeout" ? "took longer than 10 seconds to search" : "could not search";
    throw new Error(`git ${cause} that ref.\nGợi ý: try a rarer symbol, or outline one file with --outline <path>.`);
  }
  const ignore = await loadHarnixIgnore(root);
  return output
    .split("\0")
    .filter((entry) => entry !== "")
    .map((entry) => entry.slice(entry.indexOf(":") + 1))
    .filter((path) => {
      const kind = fileKind(path, extname(path).slice(1).toLowerCase());
      return (
        (kind === "source" || kind === "test" || kind === "script") && !isHiddenPath(path) && !ignore.ignores(path)
      );
    })
    .sort(compareCodeUnits);
}

export async function refsAtRef(
  root: string,
  at: AtRef,
  options: RepoMapRefsOptions,
): Promise<RepoMapRefsResultV1 & AtRef> {
  assertRefsOptions(options);
  const symbol = options.symbol.trim();
  const match = lineMatcher(symbol);
  const offset = options.offset ?? 0;
  const wanted = offset + options.limit + 1;
  const paths = await candidatePaths(root, at, symbol);
  const collected: RepoMapSymbolReferenceV1[] = [];
  for (let start = 0; start < paths.length && collected.length < wanted; start += TREE_BATCH) {
    const batch = paths.slice(start, start + TREE_BATCH);
    const entries = await treeEntries(root, at, batch);
    for (const path of batch) {
      const entry = entries.get(path);
      if (entry?.type !== "file" || entry.size > defaultRepoMapLimits.maxBytesPerFile) continue;
      collected.push(...match(await readBlob(root, at, path), path));
      if (collected.length >= wanted) break;
    }
  }
  const truncated = collected.length > offset + options.limit;
  return {
    generator: "harnix",
    schemaVersion: 1,
    scope: "project",
    status: "ready",
    ...at,
    symbol,
    limit: options.limit,
    references: collected.slice(offset, offset + options.limit),
    truncated,
    ...(truncated ? { nextOffset: offset + options.limit } : {}),
  };
}

/** The outline of the first of `targets` that the ref has; the others are the same file typed from a sub-directory. */
export async function outlineAtRef(
  root: string,
  at: AtRef,
  options: Omit<RepoMapOutlineOptions, "target">,
  targets: readonly string[],
): Promise<RepoMapOutlineResultV1 & AtRef> {
  const requested = { ...options, target: targets[0]! };
  assertOutlineOptions(requested);
  const shown = targets.filter((target) => !isHiddenPath(target));
  const entries = shown.length === 0 ? new Map<string, TreeEntry>() : await treeEntries(root, at, shown);
  const target = shown.find((path) => entries.has(path));
  if (target === undefined)
    return {
      ...makeResult("not-found", requested),
      ...at,
      hint: "No such file at that ref: with --ref pass its path, found with harnix repo-map --refs <symbol> --ref <ref>.",
    };
  const entry = entries.get(target)!;
  const found = { ...options, target };
  if (entry.type !== "file" || entry.size > defaultRepoMapLimits.maxBytesPerFile)
    return { ...makeResult("skipped", found), ...at };
  return { ...outlineContent(Buffer.from(await readBlob(root, at, target), "utf8"), found), ...at };
}
