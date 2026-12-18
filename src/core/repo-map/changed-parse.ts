import type { RepoMapSymbolOutlineV1 } from "src/core/repo-map/types.js";

/** `<base>` compares a ref with the working tree; `<base>..<head>` compares two refs. */
export interface ChangeRange {
  readonly base: string;
  readonly head?: string;
}

/** `?` is a file Git does not track yet (only a comparison with the working tree lists it). */
export type ChangeStatus = "A" | "M" | "D" | "R" | "C" | "T" | "U" | "?";

export interface ChangedEntry {
  readonly path: string;
  readonly status: ChangeStatus;
  /** The previous path of a rename or copy. */
  readonly oldPath?: string;
}

export interface LineStat {
  readonly added?: number;
  readonly deleted?: number;
  readonly binary?: true;
}

/** Inclusive line range on the new side of a diff. */
export interface LineRange {
  readonly start: number;
  readonly end: number;
}

const REF = /^[A-Za-z0-9._/@^~-]+$/u;
const USAGE =
  "Gợi ý: harnix repo-map --changed <base> | --changed <base>..<head> (refs such as main, origin/production, HEAD~3).";

function validateRef(value: string): string {
  if (value.length === 0 || value.length > 200 || value.startsWith("-") || value.includes("..") || !REF.test(value)) {
    throw new Error(`--changed needs a plain git ref, got an unusable value.\n${USAGE}`);
  }
  return value;
}

/** Splits and validates the argument of `--changed`; a ref never starts with `-` and never holds a shell character. */
export function parseChangeRange(value: string): ChangeRange {
  if (value.includes("...")) throw new Error(`--changed does not take a three-dot range.\n${USAGE}`);
  const at = value.indexOf("..");
  if (at < 0) return { base: validateRef(value) };
  return { base: validateRef(value.slice(0, at)), head: validateRef(value.slice(at + 2)) };
}

function isStatus(value: string): value is ChangeStatus {
  return "AMDRCTU".includes(value);
}

/** Reads `git diff --name-status -z`: a status token, then one path (two for a rename or copy). */
export function parseNameStatus(raw: string): ChangedEntry[] {
  const tokens = raw.split("\0");
  const entries: ChangedEntry[] = [];
  for (let index = 0; index < tokens.length;) {
    const code = tokens[index]!;
    if (code === "") break;
    const status = code.slice(0, 1);
    const twoPaths = status === "R" || status === "C";
    const first = tokens[index + 1];
    const second = tokens[index + 2];
    index += twoPaths ? 3 : 2;
    if (first === undefined || !isStatus(status)) continue;
    if (twoPaths && second !== undefined) entries.push({ path: second, status, oldPath: first });
    else entries.push({ path: first, status });
  }
  return entries;
}

/** Reads `git diff --numstat -z` into added and deleted line counts by (new) path. */
export function parseNumstat(raw: string): Map<string, LineStat> {
  const stats = new Map<string, LineStat>();
  const tokens = raw.split("\0");
  for (let index = 0; index < tokens.length; index += 1) {
    const match = /^(\d+|-)\t(\d+|-)\t(.*)$/u.exec(tokens[index]!);
    if (match === null) continue;
    const [, added, deleted, path] = match;
    const renamed = path === "";
    const key = renamed ? tokens[index + 2] : path;
    if (renamed) index += 2;
    if (key === undefined || key === "") continue;
    stats.set(key, added === "-" ? { binary: true } : { added: Number(added), deleted: Number(deleted) });
  }
  return stats;
}

function patchPath(text: string): string {
  const path = text.replace(/\t.*$/u, "");
  return path.startsWith('"') && path.endsWith('"') ? path.slice(1, -1) : path;
}

/**
 * Reads `git diff -U0`: for each path the line ranges of its hunks on the new side (a pure deletion is a one-line
 * point). A deleted file is keyed by its old path with no ranges.
 */
export function parseHunks(patch: string): Map<string, LineRange[]> {
  const files = new Map<string, LineRange[]>();
  let oldPath = "";
  let current: LineRange[] | undefined;
  for (const line of patch.split("\n")) {
    if (line.startsWith("--- ")) {
      oldPath = patchPath(line.slice(4)).replace(/^a\//u, "");
      current = undefined;
    } else if (line.startsWith("+++ ")) {
      const target = patchPath(line.slice(4));
      current = [];
      files.set(target === "/dev/null" ? oldPath : target.replace(/^b\//u, ""), current);
    } else {
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/u.exec(line);
      if (hunk === null || current === undefined) continue;
      const start = Number(hunk[1]);
      const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
      if (count > 0 || start > 0) current.push({ start, end: count === 0 ? start : start + count - 1 });
    }
  }
  return files;
}

function overlaps(symbol: RepoMapSymbolOutlineV1, range: LineRange): boolean {
  return symbol.startLine <= range.end && symbol.endLine >= range.start;
}

/** The innermost symbols that overlap a changed range: a container is listed only when nothing inside it changed. */
export function affectedSymbols(
  symbols: readonly RepoMapSymbolOutlineV1[],
  ranges: readonly LineRange[],
): RepoMapSymbolOutlineV1[] {
  const hit = symbols.filter((symbol) => ranges.some((range) => overlaps(symbol, range)));
  return hit.filter(
    (outer) =>
      !hit.some(
        (inner) =>
          inner !== outer &&
          inner.startLine >= outer.startLine &&
          inner.endLine <= outer.endLine &&
          (inner.startLine > outer.startLine || inner.endLine < outer.endLine),
      ),
  );
}
