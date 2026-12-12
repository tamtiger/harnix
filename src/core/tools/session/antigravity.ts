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

/** One Antigravity CLI transcript (`~/.gemini/antigravity-cli/brain/<id>/.system_generated/logs/transcript_full.jsonl`). */
export function antigravityStats(entries: Record<string, unknown>[]): SessionStats {
  let userTurns = 0;
  let commands = 0;
  let toolErrors = 0;
  let skillLoads = 0;
  let tokens = EMPTY_TOKENS;
  for (const entry of entries) {
    if (entry.type === "USER_INPUT") userTurns += 1;
    if (entry.source === "MODEL" && (entry.status === "ERROR" || entry.error !== undefined)) toolErrors += 1;
    if (entry.type !== "PLANNER_RESPONSE") continue;
    for (const call of list(entry.tool_calls)) {
      const name = String((obj(call).name as string | undefined) ?? "");
      if (name === "run_command") commands += 1;
      if (name.startsWith("skill_")) skillLoads += 1;
    }
    tokens = {
      input: tokens.input + num(entry.input_tokens),
      output: tokens.output + num(entry.output_tokens),
      cacheRead: tokens.cacheRead + num(entry.cache_read_tokens),
      cacheWrite: tokens.cacheWrite,
    };
  }
  return { userTurns, commands, toolErrors, skillLoads, tokens };
}

export function readAntigravity({ home, since }: ReaderInput): PlatformReport {
  const root = join(home, ".gemini", "antigravity-cli", "brain");
  const files = findFiles(root, (_path, name) => name === "transcript_full.jsonl", since);
  return reportFromFiles("antigravity", files, antigravityStats, [
    "Tool errors are model-source records with an error status; cache writes are not recorded.",
  ]);
}
