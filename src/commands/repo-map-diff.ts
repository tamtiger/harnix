import { configuredRoot } from "src/commands/repo-map-root.js";
import { compactChanged, repoMapChanged } from "src/core/repo-map/changed.js";
import { parseChangeRange, type ChangeRange } from "src/core/repo-map/changed-parse.js";
import { compactContext, repoMapContext } from "src/core/repo-map/context.js";
import { parseRepoMapListFormat, type RepoMapListFormat } from "src/core/repo-map/compact.js";
import { resolveTargetPath } from "src/core/repo-map/path-hints.js";
import {
  parseRepoMapDepth,
  parseRepoMapLimit,
  parseRepoMapOffset,
  parseRepoMapPath,
  type RepoMapCliOptions,
} from "src/cli-helpers.js";

export async function contextRepoMapInternal(
  cwd: string,
  target: string,
  limit: number,
  depth: number,
  format: RepoMapListFormat = "json",
): Promise<unknown> {
  const root = await configuredRoot(cwd);
  const result = await repoMapContext({ root, target: await resolveTargetPath(root, cwd, target), limit, depth });
  return format === "compact" ? compactContext(result) : result;
}

export async function changedRepoMapInternal(
  cwd: string,
  range: ChangeRange,
  limit: number,
  offset: number,
  format: RepoMapListFormat = "json",
): Promise<unknown> {
  const root = await configuredRoot(cwd);
  const result = await repoMapChanged({ root, range, limit, offset });
  return format === "compact" ? compactChanged(result) : result;
}

/** `--context` and `--changed`: the modes that read a file or a Git diff; undefined when neither was given. */
export async function runDiffAction(cwd: string, options: RepoMapCliOptions): Promise<unknown> {
  if (options.context === undefined && options.changed === undefined) return undefined;
  const format = parseRepoMapListFormat(options.format);
  if (options.context !== undefined) {
    return contextRepoMapInternal(
      cwd,
      parseRepoMapPath(options.context, "--context"),
      parseRepoMapLimit(options.limit ?? "10"),
      parseRepoMapDepth(options.depth ?? "2"),
      format,
    );
  }
  return changedRepoMapInternal(
    cwd,
    parseChangeRange(options.changed ?? ""),
    parseRepoMapLimit(options.limit ?? "20"),
    options.offset === undefined ? 0 : parseRepoMapOffset(options.offset),
    format,
  );
}

/** Whether the chosen mode reads the project map, so a stale cache is rebuilt once before it runs. */
export function readsProjectMap(options: RepoMapCliOptions): boolean {
  const modes = [
    options.query,
    options.outline,
    options.refs,
    options.tests,
    options.impact,
    options.context,
    options.changed,
  ];
  return options.workspace === undefined && modes.some((mode) => mode !== undefined);
}
