import { closeSync, openSync, readSync, statSync } from "node:fs";
import { extname } from "node:path";

import { selectValue } from "src/core/tools/json-select.js";
import { redactText } from "src/core/tools/redact.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

/** Bytes read from the start of a file; a larger file is described from this sample and says so. */
export const PEEK_SAMPLE_BYTES = 1024 * 1024;
const MAX_KEYS = 30;
const SAMPLE_WIDTH = 200;
type FileKind = "json" | "ndjson" | "csv" | "tsv" | "log";

function readHead(path: string, bytes: number): { text: string; size: number } {
  const stats = statSync(path);
  if (!stats.isFile()) throw new ToolUsageError("Not a regular file.", "peek <file>");
  const size = stats.size;
  const buffer = Buffer.alloc(Math.min(size, bytes));
  const fd = openSync(path, "r");
  try {
    readSync(fd, buffer, 0, buffer.length, 0);
  } finally {
    closeSync(fd);
  }
  return { text: buffer.toString("utf8").replace(/^\uFEFF/u, ""), size };
}

const clip = (value: unknown): string => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return redactText(text.length > SAMPLE_WIDTH ? `${text.slice(0, SAMPLE_WIDTH)}…` : text).text;
};

const typeOf = (value: unknown): string => (value === null ? "null" : Array.isArray(value) ? "array" : typeof value);

export function detectKind(name: string, head: string): FileKind {
  const extension = extname(name).toLowerCase();
  if (extension === ".ndjson" || extension === ".jsonl") return "ndjson";
  if (extension === ".csv") return "csv";
  if (extension === ".tsv") return "tsv";
  const first = head.trimStart();
  if (extension === ".json" || first.startsWith("[") || first.startsWith("{")) {
    const lines = first
      .split(/\r?\n/u)
      .filter((line) => line.trim() !== "")
      .slice(0, 3);
    const eachLineIsJson =
      lines.length > 1 &&
      lines.every((line) => {
        try {
          return typeof JSON.parse(line) === "object";
        } catch {
          return false;
        }
      });
    if (eachLineIsJson) return "ndjson";
    if (extension === ".json" || first.startsWith("[") || first.startsWith("{")) return "json";
  }
  return "log";
}

/** The values at depth 1 of a JSON text (array elements, or `key: value` entries), cut at the first incomplete one. */
export function topLevelItems(text: string, limit: number): { items: string[]; kind: "array" | "object" | "other" } {
  const start = text.search(/\S/u);
  const open = text[start];
  if (open !== "[" && open !== "{") return { items: [], kind: "other" };
  const items: string[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let from = start + 1;
  for (let at = start; at < text.length && items.length < limit; at += 1) {
    const char = text[at]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "[" || char === "{") depth += 1;
    else if (char === "]" || char === "}") {
      depth -= 1;
      if (depth === 0) {
        const last = text.slice(from, at).trim();
        if (last !== "") items.push(last);
        break;
      }
    } else if (char === "," && depth === 1) {
      items.push(text.slice(from, at).trim());
      from = at + 1;
    }
  }
  return { items, kind: open === "[" ? "array" : "object" };
}

interface KeyStat {
  name: string;
  types: Set<string>;
  count: number;
}

function summarize(values: unknown[], rows: number): { keys: unknown[]; samples: string[] } {
  const stats = new Map<string, KeyStat>();
  for (const value of values) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) continue;
    for (const [name, inner] of Object.entries(value)) {
      const stat = stats.get(name) ?? { name, types: new Set(), count: 0 };
      stat.types.add(typeOf(inner));
      stat.count += 1;
      stats.set(name, stat);
    }
  }
  const keys = [...stats.values()]
    .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .slice(0, MAX_KEYS)
    .map((stat) => ({ name: stat.name, types: [...stat.types].sort(), count: stat.count }));
  return { keys, samples: values.slice(0, rows).map(clip) };
}

function parseJsonLoose(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function peekJson(text: string, truncated: boolean, rows: number): Record<string, unknown> {
  const whole = truncated ? undefined : parseJsonLoose(text);
  if (whole !== undefined) {
    if (Array.isArray(whole)) return { shape: "array", count: whole.length, ...summarize(whole, rows) };
    if (typeof whole === "object" && whole !== null) {
      const entries = Object.entries(whole);
      return {
        shape: "object",
        count: entries.length,
        keys: entries.slice(0, MAX_KEYS).map(([name, value]) => ({ name, types: [typeOf(value)], count: 1 })),
        samples: entries.slice(0, rows).map(([name, value]) => clip(`${name}: ${clip(value)}`)),
      };
    }
    return { shape: typeOf(whole), count: 1, keys: [], samples: [clip(whole)] };
  }
  const { items, kind } = topLevelItems(text, 5000);
  if (kind === "array")
    return { shape: "array", count: items.length, partial: true, ...summarize(items.map(parseJsonLoose), rows) };
  return { shape: kind, count: items.length, partial: true, keys: [], samples: items.slice(0, rows).map(clip) };
}

/** Splits delimited text into records, honoring quotes (a quoted field may hold the delimiter or a newline). */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at]!;
    if (quoted) {
      if (char === '"' && text[at + 1] === '"') {
        field += '"';
        at += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[at + 1] === "\n") at += 1;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  if (field !== "" || row.length > 0) records.push([...row, field]);
  return records;
}

function columnType(values: string[]): string {
  const filled = values.filter((value) => value.trim() !== "");
  if (filled.length === 0) return "empty";
  if (filled.every((value) => /^-?\d+(?:[.,]\d+)?$/u.test(value.trim()))) return "number";
  if (filled.every((value) => /^(?:true|false)$/iu.test(value.trim()))) return "boolean";
  if (filled.every((value) => /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?/u.test(value.trim()))) return "date";
  return "string";
}

function peekDelimited(text: string, delimiter: string, truncated: boolean, rows: number): Record<string, unknown> {
  const records = parseDelimited(text, delimiter);
  if (truncated) records.pop();
  const [header = [], ...body] = records;
  const columns = header.map((name, index) => ({
    name: name.trim() === "" ? `column${index + 1}` : name.trim(),
    type: columnType(body.map((record) => record[index] ?? "")),
    filled: body.filter((record) => (record[index] ?? "").trim() !== "").length,
  }));
  return { count: body.length, columns, samples: body.slice(0, rows).map((record) => clip(record.join(delimiter))) };
}

const LEVEL = /\b(ERROR|ERR|FATAL|WARN(?:ING)?|INFO|DEBUG|TRACE)\b/u;

function peekLog(text: string, truncated: boolean, rows: number): Record<string, unknown> {
  const lines = text.split(/\r?\n/u);
  if (truncated) lines.pop();
  const filled = lines.filter((line) => line.trim() !== "");
  const levels: Record<string, number> = {};
  for (const line of filled) {
    const level = LEVEL.exec(line)?.[1]
      ?.replace(/^WARNING$/u, "WARN")
      .replace(/^ERR$/u, "ERROR");
    if (level !== undefined) levels[level] = (levels[level] ?? 0) + 1;
  }
  return {
    count: filled.length,
    levels,
    samples: filled.slice(0, rows).map(clip),
    lastLines: filled.slice(-Math.min(rows, 3)).map(clip),
  };
}

function peekNdjson(text: string, truncated: boolean, rows: number): Record<string, unknown> {
  const lines = text.split(/\r?\n/u).filter((line) => line.trim() !== "");
  if (truncated) lines.pop();
  const parsed = lines.map(parseJsonLoose);
  const bad = parsed.filter((value) => value === undefined).length;
  return {
    count: lines.length,
    invalidLines: bad,
    ...summarize(
      parsed.filter((value) => value !== undefined),
      rows,
    ),
  };
}

/** The start of the named file, or of stdin for `-`. */
async function readSource(context: ToolContext, name: string): Promise<{ text: string; size: number }> {
  if (name === "-") {
    const input = await context.readStdin();
    if (input.trim() === "")
      throw new ToolUsageError("stdin is empty.", "harnix status --checks | harnix tool peek - --select checks[].id");
    const bytes = Buffer.from(input, "utf8");
    return { text: bytes.toString("utf8", 0, PEEK_SAMPLE_BYTES).replace(/^\uFEFF/u, ""), size: bytes.length };
  }
  const path = resolveInsideCwd(context.cwd, name);
  try {
    return readHead(path, PEEK_SAMPLE_BYTES);
  } catch {
    throw new ToolUsageError("Cannot read that file.", "Pass a file below the working directory.");
  }
}

/** The whole JSON document (NDJSON: an array of its lines); a partial one is refused, its answer would be wrong. */
function parseWhole(text: string, kind: FileKind, truncated: boolean): unknown {
  if (truncated)
    throw new ToolUsageError(
      "The JSON is larger than 1 MB, so --select would see only part of it.",
      "Run peek without --select to see its shape, or read it with a script.",
    );
  const document =
    kind === "ndjson"
      ? text
          .split(/\r?\n/u)
          .filter((line) => line.trim() !== "")
          .map(parseJsonLoose)
      : parseJsonLoose(text);
  if (document === undefined) throw new ToolUsageError("The input is not valid JSON.", "--select works on JSON only.");
  return document;
}

export const PEEK_TOOL: ToolDefinition = {
  name: "peek",
  kind: "builtin",
  summary:
    "Describes a large JSON, NDJSON, CSV, TSV or log file from its first megabyte (shape, keys or columns, samples), or prints one value of a JSON by path.",
  details: {
    example: "harnix tool peek package.json --select scripts.test",
    format:
      'For the output of a command: harnix status --checks | harnix tool peek - --select checks[].id. --select takes keys and indexes: checks[0].id, checks[-1], checks[].id (every element) and ["key.with.dot"]. The answer is in value; when the path is missing, at and keys name what is really there.',
    exitCodes: "0 done, 1 the path is not in the JSON, 2 usage error or unreadable input.",
  },
  requires: [],
  args: [
    {
      name: "<file>",
      type: "positional",
      required: true,
      description: "File inside the working directory, or - for stdin.",
    },
    { name: "--rows", type: "string", description: "Samples to show (default 5, at most 50)." },
    { name: "--select", type: "string", description: "Print only the JSON value at this path, e.g. checks[0].id." },
  ],
  run: async (context): Promise<ToolOutput> => {
    const [name = ""] = context.parsed.positionals;
    const rowsOption = context.parsed.options["--rows"];
    const rows = rowsOption === undefined ? 5 : Number(rowsOption);
    if (!Number.isInteger(rows) || rows < 1 || rows > 50)
      throw new ToolUsageError("--rows must be an integer from 1 to 50.", "--rows 5");
    const head = await readSource(context, name);
    if (head.text.includes("\u0000")) return { ok: false, supported: false, reason: "The file looks binary." };
    const truncated = head.size > PEEK_SAMPLE_BYTES;
    const kind = detectKind(name, head.text);
    const select = context.parsed.options["--select"];
    if (typeof select === "string") return selectValue(parseWhole(head.text, kind, truncated), select);
    const body =
      kind === "json"
        ? peekJson(head.text, truncated, rows)
        : kind === "ndjson"
          ? peekNdjson(head.text, truncated, rows)
          : kind === "log"
            ? peekLog(head.text, truncated, rows)
            : peekDelimited(head.text, kind === "tsv" ? "\t" : ",", truncated, rows);
    return {
      ok: true,
      kind,
      sizeBytes: head.size,
      sampledBytes: Math.min(head.size, PEEK_SAMPLE_BYTES),
      truncated,
      ...body,
    };
  },
};
