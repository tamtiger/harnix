import { relative, resolve, sep } from "node:path";

import { configuredRoot } from "src/commands/repo-map-root.js";
import { outlineAtRef, refsAtRef, resolveRef } from "src/core/repo-map/at-ref.js";
import { compactOutline, compactRefs, parseRepoMapListFormat } from "src/core/repo-map/compact.js";
import {
  parseRepoMapLimit,
  parseRepoMapOffset,
  parseRepoMapOutlineLimit,
  parseRepoMapPath,
  parseRepoMapSymbol,
  type RepoMapCliOptions,
} from "src/cli-helpers.js";

/** `--refs` or `--outline` with `--ref`: neither reads nor refreshes the map of the working tree. */
export async function atRefRepoMapInternal(cwd: string, options: RepoMapCliOptions): Promise<unknown> {
  const root = await configuredRoot(cwd);
  const at = await resolveRef(root, options.ref!);
  const format = parseRepoMapListFormat(options.format);
  const offset = options.offset === undefined ? 0 : parseRepoMapOffset(options.offset);
  if (options.refs !== undefined) {
    const symbol = parseRepoMapSymbol(options.refs, "--refs");
    const limit = parseRepoMapLimit(options.limit ?? "20");
    const found = await refsAtRef(root, at, { symbol, limit, offset });
    return format === "compact" ? { ...compactRefs(found) } : found;
  }
  const target = parseRepoMapPath(options.outline!, "--outline");
  const fromCwd = relative(resolve(root), resolve(cwd, target)).split(sep).join("/");
  const targets = fromCwd === "" || fromCwd === target || fromCwd.startsWith("..") ? [target] : [target, fromCwd];
  const outline = await outlineAtRef(
    root,
    at,
    {
      limit: parseRepoMapOutlineLimit(options.limit ?? "20"),
      ...(offset === 0 ? {} : { offset }),
      ...(options.symbol === undefined ? {} : { symbol: parseRepoMapSymbol(options.symbol, "--symbol") }),
      ...(options.body === true ? { body: true } : {}),
    },
    targets,
  );
  return format === "compact" ? compactOutline(outline) : outline;
}
