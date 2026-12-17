import { readFile, stat } from "node:fs/promises";
import { extname } from "node:path";

import { gitSkipReason } from "src/core/workflow/git-skip-reason.js";
import {
  affectedSymbols,
  parseHunks,
  parseNameStatus,
  parseNumstat,
  type ChangeRange,
  type ChangedEntry,
  type LineStat,
} from "src/core/repo-map/changed-parse.js";
import { extractFileSymbols } from "src/core/repo-map/outline.js";
import { impactRepoMap, impactRepoMapTests } from "src/core/repo-map/service.js";
import type { RepoMapSymbolOutlineV1 } from "src/core/repo-map/types.js";
import { runGit } from "src/utils/git.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeProjectPath } from "src/utils/paths.js";

/** Runs `git <args>` in a directory and resolves with stdout; rejects on a failure. Injected so tests need no Git. */
export type RepoMapGitRunner = (cwd: string, args: readonly string[]) => Promise<string>;

const GIT_TIMEOUT_MS = 10_000;
/** Cap on the diff text read for hunks and on one file read for its symbols. */
export const MAX_PATCH_CHARACTERS = 1024 * 1024;
export const MAX_FILE_CHARACTERS = 256 * 1024;
const NEIGHBOURS = 5;

export const defaultRepoMapGit: RepoMapGitRunner = (cwd, args) => runGit(cwd, args, GIT_TIMEOUT_MS);

export interface RepoMapChangedOptions {
  readonly root: string;
  readonly range: ChangeRange;
  readonly limit: number;
  readonly offset?: number;
  readonly git?: RepoMapGitRunner;
}

export interface ChangedFile {
  readonly path: string;
  readonly status: ChangedEntry["status"];
  readonly oldPath?: string;
  readonly added?: number;
  readonly deleted?: number;
  readonly binary?: true;
  /** Innermost symbols that overlap a changed hunk; absent when the file could not be read. */
  readonly affected?: readonly RepoMapSymbolOutlineV1[];
  /** Why `affected` is absent: `binary`, `deleted`, `too-large` or `unreadable`. */
  readonly note?: string;
  /** Direct importers and the tests of the file from the cache; only when comparing with the working tree. */
  readonly dependents?: readonly string[];
  readonly tests?: readonly string[];
}

export interface RepoMapChangedResult {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly scope: "project";
  readonly status: "ready";
  readonly range: ChangeRange;
  /** `working-tree`: symbols come from the files on disk; `git`: from `git show <head>:<path>`, so no cache lookups. */
  readonly headSource: "working-tree" | "git";
  readonly total: number;
  readonly limit: number;
  readonly offset: number;
  readonly files: readonly ChangedFile[];
  readonly truncated: boolean;
  readonly nextOffset?: number;
  /** True when the diff text was longer than the cap, so some hunks were not read. */
  readonly outputTruncated?: true;
}

function gitFailure(error: unknown): Error {
  switch (gitSkipReason(error)) {
    case "no-git":
      return new Error("--changed needs a Git repository.\nGợi ý: run it inside a Git work tree.");
    case "git-timeout":
      return new Error(
        "git took longer than 10 seconds to compare these refs.\nGợi ý: narrow the range, for example HEAD~5..HEAD.",
      );
    default:
      return new Error(
        "git could not compare these refs.\nGợi ý: check each ref with git rev-parse --verify <ref>, fetch it first if it is remote.",
      );
  }
}

async function readDiffs(root: string, range: ChangeRange, git: RepoMapGitRunner): Promise<[string, string, string]> {
  const spec = range.head === undefined ? [range.base] : [range.base, range.head];
  const common = ["diff", "--relative", "--no-ext-diff", "--no-color"];
  // allSettled, not all: a failed command must not return while its siblings still hold the directory.
  const settled = await Promise.allSettled([
    git(root, [...common, "--name-status", "-z", ...spec, "--"]),
    git(root, [...common, "--numstat", "-z", ...spec, "--"]),
    git(root, [...common, "-U0", ...spec, "--"]),
  ]);
  const failed = settled.find((entry): entry is PromiseRejectedResult => entry.status === "rejected");
  if (failed !== undefined) throw gitFailure(failed.reason);
  const [names, numbers, patch] = settled.map((entry) => (entry as PromiseFulfilledResult<string>).value);
  return [names!, numbers!, patch!];
}

async function readContent(
  options: RepoMapChangedOptions,
  git: RepoMapGitRunner,
  path: string,
): Promise<{ text: string } | { note: "too-large" | "unreadable" }> {
  try {
    if (options.range.head !== undefined) {
      const text = await git(options.root, ["show", `${options.range.head}:./${path}`]);
      return text.length > MAX_FILE_CHARACTERS ? { note: "too-large" } : { text };
    }
    const target = await resolveSafeProjectPath(options.root, path);
    if ((await stat(target)).size > MAX_FILE_CHARACTERS) return { note: "too-large" };
    return { text: await readFile(target, "utf8") };
  } catch {
    return { note: "unreadable" };
  }
}

async function describeFile(
  options: RepoMapChangedOptions,
  git: RepoMapGitRunner,
  entry: ChangedEntry,
  lineStat: LineStat | undefined,
  hunks: ReturnType<typeof parseHunks>,
): Promise<ChangedFile> {
  const base: ChangedFile = {
    path: entry.path,
    status: entry.status,
    ...(entry.oldPath === undefined ? {} : { oldPath: entry.oldPath }),
    ...(lineStat?.added === undefined ? {} : { added: lineStat.added, deleted: lineStat.deleted ?? 0 }),
    ...(lineStat?.binary === true ? { binary: true as const } : {}),
  };
  if (entry.status === "D") return { ...base, note: "deleted" };
  if (lineStat?.binary === true) return { ...base, note: "binary" };
  const content = await readContent(options, git, entry.path);
  if ("note" in content) return { ...base, note: content.note };
  const ranges = hunks.get(entry.path);
  if (ranges === undefined) return { ...base, note: "unreadable" };
  const symbols = extractFileSymbols(content.text, extname(entry.path));
  return { ...base, affected: affectedSymbols(symbols, ranges) };
}

async function withNeighbours(root: string, file: ChangedFile): Promise<ChangedFile> {
  if (file.status === "D") return file;
  const [impact, tests] = await Promise.all([
    impactRepoMap({ root, target: file.path, depth: 1, limit: NEIGHBOURS }),
    impactRepoMapTests({ root, target: file.path, limit: NEIGHBOURS }),
  ]);
  return {
    ...file,
    ...(impact.status === "ready" ? { dependents: impact.dependents.map((dependent) => dependent.path) } : {}),
    ...(tests.status === "ready" ? { tests: tests.tests } : {}),
  };
}

/**
 * The files that differ between a ref and the working tree (or between two refs), with the symbols each change
 * touches. Read-only: Git runs with an argument array and no shell, and the cache is only read.
 */
export async function repoMapChanged(options: RepoMapChangedOptions): Promise<RepoMapChangedResult> {
  const git = options.git ?? defaultRepoMapGit;
  const [names, numbers, rawPatch] = await readDiffs(options.root, options.range, git);
  const entries = parseNameStatus(names).sort((left, right) => compareCodeUnits(left.path, right.path));
  const stats = parseNumstat(numbers);
  const hunks = parseHunks(rawPatch.slice(0, MAX_PATCH_CHARACTERS));
  const offset = options.offset ?? 0;
  const page = entries.slice(offset, offset + options.limit);
  const described = await Promise.all(
    page.map((entry) => describeFile(options, git, entry, stats.get(entry.path), hunks)),
  );
  const workingTree = options.range.head === undefined;
  const files = workingTree
    ? await Promise.all(described.map((file) => withNeighbours(options.root, file)))
    : described;
  const more = offset + page.length < entries.length;
  return {
    generator: "harnix",
    schemaVersion: 1,
    scope: "project",
    status: "ready",
    range: options.range,
    headSource: workingTree ? "working-tree" : "git",
    total: entries.length,
    limit: options.limit,
    offset,
    files,
    truncated: more,
    ...(more ? { nextOffset: offset + page.length } : {}),
    ...(rawPatch.length > MAX_PATCH_CHARACTERS ? { outputTruncated: true as const } : {}),
  };
}

/** One short string per file, as the other `--format compact` modes do. */
export function compactChanged(result: RepoMapChangedResult): Record<string, unknown> {
  return {
    ...result,
    format: "compact",
    files: result.files.map((file) => {
      const counts = file.added === undefined ? "" : ` +${file.added}/-${file.deleted ?? 0}`;
      const symbols = (file.affected ?? [])
        .map((symbol) => `${symbol.container === undefined ? "" : `${symbol.container}.`}${symbol.name}`)
        .join(",");
      return `${file.status} ${file.path}${counts}${symbols === "" ? "" : ` [${symbols}]`}${file.note === undefined ? "" : ` (${file.note})`}${file.dependents === undefined ? "" : ` deps=${file.dependents.length}`}${file.tests === undefined ? "" : ` tests=${file.tests.length}`}`;
    }),
  };
}
