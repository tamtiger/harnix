import { harnixCounter } from "src/core/tools/session/harnix-command.js";
import { join } from "node:path";

import {
  EMPTY_TOKENS,
  findFiles,
  list,
  num,
  obj,
  reportFromFiles,
  type PlatformReport,
  type ReaderInput,
  type SessionStats,
} from "src/core/tools/session/types.js";

/** Argument values are sometimes stored JSON-encoded. */
function unquoted(value: unknown): unknown {
  if (typeof value !== "string" || !value.startsWith('"')) return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

/** One Antigravity CLI transcript (`~/.gemini/antigravity-cli/brain/<id>/.system_generated/logs/transcript_full.jsonl`). */
export function antigravityStats(entries: Record<string, unknown>[]): SessionStats {
  let userTurns = 0;
  let commands = 0;
  let toolErrors = 0;
  let skillLoads = 0;
  const harnix = harnixCounter();
  // Results carry no call id: they follow their planner response in the order of its calls.
  let pending: string[] = [];
  let callNumber = 0;
  let tokens = EMPTY_TOKENS;
  for (const entry of entries) {
    if (entry.type === "USER_INPUT") userTurns += 1;
    const failed = entry.source === "MODEL" && (entry.status === "ERROR" || entry.error !== undefined);
    if (failed) toolErrors += 1;
    if (entry.source === "MODEL" && entry.type !== "PLANNER_RESPONSE") {
      const id = pending.shift();
      if (failed && id !== undefined) harnix.failed(id);
    }
    if (entry.type !== "PLANNER_RESPONSE") continue;
    pending = [];
    for (const call of list(entry.tool_calls)) {
      const id = String((callNumber += 1));
      pending.push(id);
      const name = String((obj(call).name as string | undefined) ?? "");
      if (name === "run_command") {
        commands += 1;
        harnix.call(id, unquoted(obj(obj(call).args).CommandLine));
      }
      if (name.startsWith("skill_")) skillLoads += 1;
    }
    tokens = {
      input: tokens.input + num(entry.input_tokens),
      output: tokens.output + num(entry.output_tokens),
      cacheRead: tokens.cacheRead + num(entry.cache_read_tokens),
      cacheWrite: tokens.cacheWrite,
    };
  }
  return { userTurns, commands, toolErrors, skillLoads, ...harnix.counts(), tokens };
}

export function readAntigravity({ home, since }: ReaderInput): PlatformReport {
  const root = join(home, ".gemini", "antigravity-cli", "brain");
  const files = findFiles(root, (_path, name) => name === "transcript_full.jsonl", since);
  return reportFromFiles("antigravity", files, antigravityStats, [
    "Tool errors are model-source records with an error status; cache writes are not recorded.",
  ]);
}
