import { join } from "node:path";

const EDIT_TOOLS = new Set(["str_replace", "fs_write", "fs_append", "delete_file"]);
const READ_TOOLS = new Set(["read_file", "fs_read", "read_code"]);

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createKiro = (h) => ({
  root: (home) => join(home, ".kiro"),
  find: (root) => h.expand(root, ["sessions", /^[^.]/u, /^sess_/u, "messages.jsonl"]),
  /** `tool_result` pairs with `tool_call` by `toolCallId`; the only working directory is `args.cwd` of a command. */
  parse(text) {
    const { entries, stats } = h.readEntries(text);
    const events = [];
    const workdirs = [];
    for (const entry of entries) {
      const payload = entry?.payload;
      if (payload?.type === "tool_result") {
        events.push(h.result(payload.toolCallId, payload.content, payload.success === false));
        continue;
      }
      if (payload?.type !== "tool_call") continue;
      const name = String(payload.toolName);
      if (name.startsWith("execute_")) {
        events.push(h.command(payload.args?.command, payload.toolCallId));
        if (typeof payload.args?.cwd === "string") workdirs.push(payload.args.cwd);
      } else if (EDIT_TOOLS.has(name)) events.push(h.edit(payload.args?.path));
      else if (READ_TOOLS.has(name)) events.push(h.read(payload.args?.path));
    }
    return h.parsed(events, workdirs, stats);
  },
});
