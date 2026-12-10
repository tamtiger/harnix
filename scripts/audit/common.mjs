// Shared helpers of the agent-usage audit. Read-only: this module only parses text and lists directories.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

/** A tool result keeps only its two ends: enough to classify it, never the whole output. */
const KEEP_ENDS = 1500;
const MAX_ANCESTORS = 12;

export const normalize = (path) =>
  String(path ?? "")
    .split("\\")
    .join("/");

const childOf = (options) => (options?.child === true ? { child: true } : {});

export const command = (text, callId, options) => ({
  kind: "command",
  command: String(text ?? ""),
  callId,
  ...childOf(options),
});
export const edit = (path) => ({ kind: "edit", path: normalize(path) });
/** `options.range` (`offset:limit` or `start:end`) tells a paged read of one file from a repeated read of the same lines. */
export const read = (path, options) => ({
  kind: "read",
  path: normalize(path),
  ...(typeof options?.range === "string" ? { range: options.range } : {}),
  ...childOf(options),
});
/** `a:b` when either bound is a number, undefined for a whole-file read. */
export const rangeOf = (first, second) => {
  const bound = (value) => (typeof value === "number" && Number.isFinite(value) ? String(value) : "");
  const range = `${bound(first)}:${bound(second)}`;
  return range === ":" ? undefined : range;
};
/** The agent loaded the Harnix steering document by itself (Kiro lists it in a `steering_inclusion` record). */
export const steering = () => ({ kind: "steering" });
/** A recursive text search made by a native tool (`grep`, `glob`), which has no shell command line to read. */
export const search = (callId, options) => ({ kind: "search", callId, ...childOf(options) });
export { shapeOfPattern } from "./search-shape.mjs";
/** The closed shape name of a native search's pattern (see `search-shape.mjs`); the pattern itself never leaves. */
export const searchShape = (shape, callId, options) => ({ kind: "searchShape", shape, callId, ...childOf(options) });
const HOOK_EVENTS = new Set(["UserPromptSubmit", "PreToolUse"]);
/** A Harnix hook reminder the platform recorded in the transcript: only the event name leaves, never the text. */
export const hook = (event) => (HOOK_EVENTS.has(event) ? { kind: "hook", event } : undefined);
/**
 * A subagent call: only whether its prompt names repo-map and whether its role is a reviewer leave the adapter, never
 * the prompt or the role text.
 */
export const subagent = (promptHasRepoMap, callId, options) => ({
  kind: "subagent",
  promptHasRepoMap: promptHasRepoMap === true,
  ...(options?.isReviewer === true ? { isReviewer: true } : {}),
  callId,
  ...childOf(options),
});
export const isReviewerName = (name) => /review|test-analyzer/iu.test(String(name ?? ""));

/** Whether a session directory sits inside a repository with `.harnix/config.yaml`; only the answer leaves. */
export function inHarnixRepo(directory) {
  let current = directory;
  for (let level = 0; level < MAX_ANCESTORS; level += 1) {
    if (existsSync(join(current, ".harnix", "config.yaml"))) return true;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return false;
}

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
