import type { PageMask } from "src/core/tools/page/mask.js";

export const MAX_DIFF_FILES = 200;
export const MAX_FILE_DIFF_CHARACTERS = 64 * 1024;
export const MAX_SHOWN_LINE = 8000;

export type CutReason = "binary" | "file-limit" | "diff-too-large" | "long-lines" | "page-limit" | "not-read";

export interface DiffLine {
  kind: "add" | "del" | "same" | "hunk";
  /** The number in the new file, or in the old file for a deleted line; absent on a hunk header. */
  line?: number;
  text: string;
}

export interface FileDiff {
  path: string;
  /** The former path of a renamed file. */
  from?: string;
  change: "added" | "deleted" | "renamed" | "modified";
  lines: DiffLine[];
  added: number;
  removed: number;
  /** Why part of the file is not shown. */
  cut?: CutReason;
  redactions: number;
}

export type GroupId = "config" | "source" | "test" | "docs" | "generated";

/** The reading order of a change: what can break data or a build first, what nobody reads last. */
export const GROUPS: readonly { id: GroupId; title: string }[] = [
  { id: "config", title: "Cấu hình, schema, migration" },
  { id: "source", title: "Mã nguồn" },
  { id: "test", title: "Test" },
  { id: "docs", title: "Tài liệu" },
  { id: "generated", title: "File sinh ra và lockfile" },
];

/** The first match decides; a path that matches none is source code. */
const GROUP_RULES: readonly [GroupId, RegExp][] = [
  [
    "generated",
    /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.lock|Gemfile\.lock|Cargo\.lock|poetry\.lock|uv\.lock|go\.sum|packages\.lock\.json)$/u,
  ],
  ["generated", /(?:^|\/)(?:\.harnix|dist|coverage|__snapshots__)\//u],
  ["generated", /\.(?:min\.(?:js|css)|map|snap|golden\.json|g\.cs|designer\.cs)$/iu],
  ["test", /(?:^|\/)(?:tests?|__tests__|specs?|e2e)\/|[._-](?:test|spec)\.[a-z]+$|Tests?\.(?:cs|java|kt|php)$/u],
  ["docs", /(?:^|\/)docs?\/|\.(?:md|mdx|rst|adoc|txt)$/iu],
  ["config", /(?:^|\/)(?:migrations?|schemas?|\.github)\//iu],
  [
    "config",
    /(?:^|\/)(?:package\.json|[^/]*\.config\.[cm]?[jt]s|tsconfig[^/]*\.json|appsettings[^/]*\.json|Dockerfile[^/]*|\.env[^/]*)$/u,
  ],
  ["config", /\.(?:ya?ml|toml|ini|sql|prisma|proto|graphql|csproj|sln|props|targets|tf)$/iu],
];

export function groupOf(path: string): GroupId {
  return GROUP_RULES.find(([, pattern]) => pattern.test(path))?.[0] ?? "source";
}

const SIMPLE_ESCAPES: Readonly<Record<string, number>> = {
  a: 7,
  b: 8,
  t: 9,
  n: 10,
  v: 11,
  f: 12,
  r: 13,
  '"': 34,
  "\\": 92,
};

/** Git quotes a path that holds a quote, a backslash or a control character, in C style with octal bytes. */
export function unquotePath(text: string): string {
  if (!text.startsWith('"') || !text.endsWith('"')) return text;
  const bytes: Buffer[] = [];
  for (const match of text.slice(1, -1).matchAll(/\\([0-7]{3})|\\(.)|([^\\]+)/gsu)) {
    if (match[1] !== undefined) bytes.push(Buffer.from([Number.parseInt(match[1], 8)]));
    else if (match[2] !== undefined) bytes.push(Buffer.from([SIMPLE_ESCAPES[match[2]] ?? match[2].charCodeAt(0)]));
    else bytes.push(Buffer.from(match[3]!));
  }
  return Buffer.concat(bytes).toString("utf8");
}

/** The path of a `---` or `+++` line, or undefined for `/dev/null`. Git ends a path that holds a space with a tab. */
function markerPath(value: string): string | undefined {
  const path = unquotePath(value.replace(/\t$/u, ""));
  return path === "/dev/null" ? undefined : path.slice(2);
}

/** `a/x b/x` names one file twice when there is no other header line (an empty, binary or mode-only change). */
function headerPath(rest: string): string {
  if (rest.startsWith('"')) return unquotePath(rest.slice(0, (rest.length - 1) / 2)).slice(2);
  return rest.slice(2, (rest.length - 1) / 2);
}

interface Header {
  path: string;
  from?: string;
  change: FileDiff["change"];
  binary: boolean;
}

function readHeader(lines: readonly string[]): Header {
  const value = (prefix: string): string | undefined =>
    lines.find((line) => line.startsWith(prefix))?.slice(prefix.length);
  const from = value("rename from ") ?? value("copy from ");
  const to = value("rename to ") ?? value("copy to ");
  const after = value("+++ ");
  const before = value("--- ");
  const path =
    (to === undefined ? undefined : unquotePath(to)) ??
    (after === undefined ? undefined : markerPath(after)) ??
    (before === undefined ? undefined : markerPath(before)) ??
    headerPath(lines[0]!.slice("diff --git ".length));
  const change = lines.some((line) => line.startsWith("new file mode "))
    ? "added"
    : lines.some((line) => line.startsWith("deleted file mode "))
      ? "deleted"
      : from === undefined
        ? "modified"
        : "renamed";
  return {
    path,
    change,
    binary: lines.some((line) => line.startsWith("Binary files ") || line === "GIT binary patch"),
    ...(from === undefined ? {} : { from: unquotePath(from) }),
  };
}

/** Splits the output of `git diff` into its files, in Git's order. */
export function parseGitDiff(output: string, mask: PageMask): FileDiff[] {
  const starts = [...output.matchAll(/^diff --git /gmu)].map((match) => match.index);
  return starts.map((start, index) => parseSection(output.slice(start, starts[index + 1]), mask));
}

function parseSection(section: string, mask: PageMask): FileDiff {
  const lines = section.replace(/\n$/u, "").split("\n");
  const firstHunk = lines.findIndex((line) => line.startsWith("@@ "));
  const header = readHeader(firstHunk < 0 ? lines : lines.slice(0, firstHunk));
  const { binary, ...rest } = header;
  if (binary) return { ...rest, lines: [], added: 0, removed: 0, cut: "binary", redactions: 0 };
  const body = firstHunk < 0 ? [] : lines.slice(firstHunk);
  return { ...rest, ...readHunks(rest.path, body, mask) };
}

/** A new file Git does not track yet, shown as if every line was added. */
export function untrackedDiff(path: string, text: string, mask: PageMask): FileDiff {
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  const body = [`@@ -0,0 +1,${lines.length} @@`, ...lines.map((line) => `+${line}`)];
  return { path, change: "added", ...readHunks(path, lines.length === 0 ? [] : body, mask) };
}

/** A file whose content is not shown, with the reason. */
export function unreadDiff(path: string, change: FileDiff["change"], cut: CutReason): FileDiff {
  return { path, change, lines: [], added: 0, removed: 0, cut, redactions: 0 };
}

function readHunks(
  path: string,
  body: readonly string[],
  mask: PageMask,
): Pick<FileDiff, "lines" | "added" | "removed" | "cut" | "redactions"> {
  const added = body.filter((line) => line.startsWith("+")).length;
  const removed = body.filter((line) => line.startsWith("-")).length;
  const { kept, cut: tooLarge } = keepWithin(body, MAX_FILE_DIFF_CHARACTERS);
  const long = kept.some((line) => line.length > MAX_SHOWN_LINE);
  const short = kept.map((line) => (line.length > MAX_SHOWN_LINE ? `${line.slice(0, MAX_SHOWN_LINE)}…` : line));
  // Settings hold values without quotes; masking those in source code would hide `token: string` from the reviewer.
  const hidden = mask(short.join("\n"), groupOf(path) === "config" ? "settings" : "code");
  const reason: CutReason | undefined = tooLarge ? "diff-too-large" : long ? "long-lines" : undefined;
  return {
    lines: body.length === 0 ? [] : numberLines(hidden.text.split("\n")),
    added,
    removed,
    redactions: hidden.masked,
    ...(reason === undefined ? {} : { cut: reason }),
  };
}

function keepWithin(lines: readonly string[], limit: number): { kept: readonly string[]; cut: boolean } {
  let size = 0;
  for (const [index, line] of lines.entries()) {
    // One line longer than the limit is shortened by the line limit instead of hiding the whole file.
    size += Math.min(line.length, MAX_SHOWN_LINE) + 1;
    if (size > limit) return { kept: lines.slice(0, index), cut: true };
  }
  return { kept: lines, cut: false };
}

function numberLines(body: readonly string[]): DiffLine[] {
  let before = 0;
  let after = 0;
  return body.map((raw): DiffLine => {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/u.exec(raw);
    if (hunk !== null) {
      before = Number(hunk[1]);
      after = Number(hunk[2]);
      return { kind: "hunk", text: raw };
    }
    const text = raw.slice(1).replace(/\r$/u, "");
    if (raw.startsWith("+")) return { kind: "add", line: after++, text };
    if (raw.startsWith("-")) return { kind: "del", line: before++, text };
    // "\ No newline at end of file" describes the line above it and has no number.
    if (raw.startsWith("\\")) return { kind: "hunk", text: raw };
    before += 1;
    return { kind: "same", line: after++, text };
  });
}
