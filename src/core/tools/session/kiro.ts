import { harnixCounter } from "src/core/tools/session/harnix-command.js";
import { join } from "node:path";

import {
  findFiles,
  obj,
  reportFromFiles,
  type PlatformReport,
  type ReaderInput,
  type SessionStats,
} from "src/core/tools/session/types.js";

/** One Kiro session (`~/.kiro/sessions/<dir>/sess_<id>/messages.jsonl`). */
export function kiroStats(entries: Record<string, unknown>[]): SessionStats {
  let userTurns = 0;
  let commands = 0;
  let toolErrors = 0;
  let skillLoads = 0;
  const harnix = harnixCounter();
  for (const entry of entries) {
    const payload = obj(entry.payload);
    if (payload.type === "user") userTurns += 1;
    if (payload.type === "tool_result" && payload.success === false) {
      toolErrors += 1;
      harnix.failed(String(payload.toolCallId));
    }
    if (payload.type !== "tool_call") continue;
    const name = String((payload.toolName as string | undefined) ?? "");
    if (name.startsWith("execute_")) {
      commands += 1;
      harnix.call(String(payload.toolCallId), obj(payload.args).command);
    }
    if (name === "disclose_context") skillLoads += 1;
  }
  return { userTurns, commands, toolErrors, skillLoads, ...harnix.counts(), tokens: null };
}

export function readKiro({ home, since }: ReaderInput): PlatformReport {
  const files = findFiles(join(home, ".kiro", "sessions"), (_path, name) => name === "messages.jsonl", since);
  return reportFromFiles(
    "kiro",
    files,
    kiroStats,
    ["Skill loads are disclose_context calls."],
    "Kiro records credits, not tokens.",
  );
}
