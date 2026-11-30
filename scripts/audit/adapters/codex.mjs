import { join } from "node:path";

const PATCH_FILE = /^\*\*\* (?:Update|Add|Delete) File: (.+)$/gmu;

function shellCommand(argumentsText) {
  try {
    const arguments_ = JSON.parse(argumentsText);
    const argv = arguments_.command ?? arguments_.cmd;
    return Array.isArray(argv) ? String(argv.at(-1) ?? "") : String(argv ?? "");
  } catch {
    return "";
  }
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createCodex = (h) => ({
  // The rollout layout follows the documented ~/.codex/sessions/YYYY/MM/DD files; it was not checked on a real session.
  root: (home, env) => env.CODEX_HOME ?? join(home, ".codex"),
  find: (root) => h.expand(root, ["sessions", /^\d+$/u, /^\d+$/u, /^\d+$/u, /^rollout-.*\.jsonl$/u]),
  parse(text) {
    const { entries, stats } = h.readEntries(text);
    const events = [];
    for (const entry of entries) {
      const payload = entry?.type === "response_item" ? entry.payload : undefined;
      if (payload === undefined) continue;
      if (payload.type === "function_call" && /^(shell|exec_command|container\.exec)$/u.test(String(payload.name)))
        events.push(h.command(shellCommand(payload.arguments), payload.call_id));
      else if (payload.type === "function_call_output") events.push(h.result(payload.call_id, payload.output, false));
      else if (payload.type === "custom_tool_call" && payload.name === "apply_patch")
        for (const match of String(payload.input ?? "").matchAll(PATCH_FILE)) events.push(h.edit(match[1]));
    }
    return h.parsed(events, [], stats);
  },
});
