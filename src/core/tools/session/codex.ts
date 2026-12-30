import { harnixCounter } from "src/core/tools/session/harnix-command.js";
import { join } from "node:path";

import {
  findFiles,
  num,
  obj,
  reportFromFiles,
  type PlatformReport,
  type ReaderInput,
  type SessionStats,
  type Tokens,
} from "src/core/tools/session/types.js";

const SHELL_CALLS = new Set(["shell", "exec_command", "container.exec", "exec"]);

/** The command of a shell call: JSON arguments with `cmd` or `command` (a string or argv), or plain input. */
function shellText(raw: unknown): unknown {
  if (typeof raw !== "string" || !raw.startsWith("{")) return raw;
  try {
    const { cmd, command } = obj(JSON.parse(raw) as unknown);
    const value = cmd ?? command;
    if (!Array.isArray(value)) return value;
    // `bash -lc <script>` carries the command in its last item; any other argument list is the command itself.
    return /^-l?c$|^-command$/iu.test(String(value.at(-2))) ? value.at(-1) : value.join(" ");
  } catch {
    return raw;
  }
}

/** One Codex rollout (`~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl`). Tokens are the last running total of the file. */
export function codexStats(entries: Record<string, unknown>[]): SessionStats {
  let userTurns = 0;
  let commands = 0;
  const harnix = harnixCounter();
  let tokens: Tokens | null = null;
  for (const entry of entries) {
    const payload = obj(entry.payload);
    if (entry.type === "event_msg" && payload.type === "task_started") userTurns += 1;
    if (
      entry.type === "response_item" &&
      (payload.type === "function_call" || payload.type === "custom_tool_call") &&
      SHELL_CALLS.has(String(payload.name))
    ) {
      commands += 1;
      harnix.call(String(payload.call_id), shellText(payload.arguments ?? payload.input));
    }
    if (entry.type === "event_msg" && payload.type === "token_count") {
      const total = obj(obj(payload.info).total_token_usage);
      if (Object.keys(total).length > 0) {
        tokens = {
          input: num(total.input_tokens),
          output: num(total.output_tokens),
          cacheRead: num(total.cached_input_tokens),
          cacheWrite: num(total.cache_write_input_tokens),
        };
      }
    }
  }
  const { cliSkillLoads } = harnix.counts();
  return { userTurns, commands, toolErrors: null, skillLoads: null, cliSkillLoads, harnixErrors: null, tokens };
}

export function readCodex({ home, env, since }: ReaderInput): PlatformReport {
  const root = join(env.CODEX_HOME ?? join(home, ".codex"), "sessions");
  const files = findFiles(root, (_path, name) => name.startsWith("rollout-") && name.endsWith(".jsonl"), since);
  return reportFromFiles("codex", files, codexStats, [
    "Turns are task_started events; tool errors and skill loads are not recorded in a form Harnix can read.",
    "Input tokens include cached input tokens, as Codex records them.",
  ]);
}
