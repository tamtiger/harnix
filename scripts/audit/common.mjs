// Shared helpers of the agent-usage audit. Read-only: this module only parses text and lists directories.
import { readdirSync } from "node:fs";
import { join } from "node:path";

/** A tool result keeps only its two ends: enough to classify it, never the whole output. */
const KEEP_ENDS = 1500;

export const normalize = (path) =>
  String(path ?? "")
    .split("\\")
    .join("/");

export const command = (text, callId) => ({ kind: "command", command: String(text ?? ""), callId });
export const edit = (path) => ({ kind: "edit", path: normalize(path) });
export const read = (path) => ({ kind: "read", path: normalize(path) });

export function result(callId, content, failed) {
  const text = String(content ?? "");
  const kept = text.length > 2 * KEEP_ENDS ? `${text.slice(0, KEEP_ENDS)}\n${text.slice(-KEEP_ENDS)}` : text;
  return { kind: "result", callId, length: text.length, text: kept, failed: failed === true };
}

/** Parses JSON Lines. A broken or partial line is counted in `stats.unparsed`, never an error. */
export function readEntries(text) {
  const stats = { lines: 0, unparsed: 0 };
  const entries = [];
  for (const line of text.split("\n")) {
    if (line.length === 0) continue;
    stats.lines += 1;
    try {
      entries.push(JSON.parse(line));
    } catch {
      stats.unparsed += 1;
    }
  }
  return { entries, stats };
}

export const parsed = (events, workdirs, stats) => ({
  events,
  workdirs: [...new Set(workdirs)],
  lines: stats.lines,
  unparsedLines: stats.unparsed,
});

/** Directory shapes below an agent root: a string matches one name, a RegExp matches the names that fit it. */
export function expand(base, segments) {
  let level = [base];
  for (const segment of segments) {
    const next = [];
    for (const directory of level) {
      let names = [];
      try {
        names = readdirSync(directory);
      } catch {
        continue;
      }
      for (const name of names)
        if (typeof segment === "string" ? name === segment : segment.test(name)) next.push(join(directory, name));
    }
    level = next;
  }
  return level;
}
