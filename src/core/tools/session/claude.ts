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
  type Tokens,
} from "src/core/tools/session/types.js";

const SHELL_TOOLS = new Set(["Bash", "PowerShell"]);

/** One Claude Code transcript (`~/.claude/projects/<project>/<session>.jsonl`). Tokens count each message id once. */
export function claudeStats(entries: Record<string, unknown>[]): SessionStats {
  let userTurns = 0;
  let commands = 0;
  let toolErrors = 0;
  let skillLoads = 0;
  const harnix = harnixCounter();
  const usageByMessage = new Map<string, Tokens>();
  for (const entry of entries) {
    if (entry.isSidechain === true) continue;
    const message = obj(entry.message);
    const content = message.content;
    if (entry.type === "user" && entry.isMeta !== true) {
      const parts = list(content);
      if (typeof content === "string" || parts.some((part) => obj(part).type === "text")) userTurns += 1;
      for (const part of parts) {
        if (obj(part).type !== "tool_result" || obj(part).is_error !== true) continue;
        toolErrors += 1;
        harnix.failed(String(obj(part).tool_use_id));
      }
    }
    if (entry.type !== "assistant") continue;
    for (const part of list(content)) {
      const block = obj(part);
      if (block.type !== "tool_use") continue;
      if (SHELL_TOOLS.has(String(block.name))) {
        commands += 1;
        harnix.call(String(block.id), obj(block.input).command);
      }
      if (block.name === "Skill") skillLoads += 1;
    }
    const usage = obj(message.usage);
    if (typeof message.id === "string" && Object.keys(usage).length > 0) {
      usageByMessage.set(message.id, {
        input: num(usage.input_tokens),
        output: num(usage.output_tokens),
        cacheRead: num(usage.cache_read_input_tokens),
        cacheWrite: num(usage.cache_creation_input_tokens),
      });
    }
  }
  const tokens = [...usageByMessage.values()].reduce(
    (sum, next) => ({
      input: sum.input + next.input,
      output: sum.output + next.output,
      cacheRead: sum.cacheRead + next.cacheRead,
      cacheWrite: sum.cacheWrite + next.cacheWrite,
    }),
    EMPTY_TOKENS,
  );
  return { userTurns, commands, toolErrors, skillLoads, ...harnix.counts(), tokens };
}

export function readClaude({ home, env, since }: ReaderInput): PlatformReport {
  const root = join(env.CLAUDE_CONFIG_DIR ?? join(home, ".claude"), "projects");
  const files = findFiles(root, (path, name) => name.endsWith(".jsonl") && !/[\\/]subagents[\\/]/u.test(path), since);
  return reportFromFiles("claude", files, claudeStats, ["Subagent transcripts are not counted."]);
}
