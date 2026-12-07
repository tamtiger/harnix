import { join } from "node:path";

const EDIT_TOOLS = new Set(["str_replace", "fs_write", "fs_append", "delete_file"]);
const READ_TOOLS = new Set(["read_file", "fs_read", "read_code", "read_files"]);
const SEARCH_TOOLS = new Set(["grep_search", "file_search"]);
const REPO_MAP = /repo-map/u;
const HARNIX_STEERING = /(?:^|[\\/])harnix\.md$/u;

/** The event of a record that is not a tool call: a result, a subagent start or the steering Kiro loaded by itself. */
function recordEvent(h, payload) {
  if (payload.type === "tool_result") return h.result(payload.toolCallId, payload.content, payload.success === false);
  if (payload.type === "sub_agent_start")
    return h.subagent(REPO_MAP.test(String(payload.prompt ?? "")), undefined, {
      isReviewer: h.isReviewerName(payload.subAgentName),
    });
  if (payload.type !== "steering_inclusion") return undefined;
  const documents = Array.isArray(payload.documents) ? payload.documents : [];
  return documents.some((document) => typeof document === "string" && HARNIX_STEERING.test(document))
    ? h.steering()
    : undefined;
}

/** The event of one `tool_call`, or undefined for a tool the audit does not follow. */
function callEvent(h, payload) {
  const name = String(payload.toolName);
  const args = payload.args ?? {};
  if (name.startsWith("execute_")) return h.command(args.command, payload.toolCallId);
  if (EDIT_TOOLS.has(name)) return h.edit(args.path);
  if (READ_TOOLS.has(name)) return h.read(args.path, { range: h.rangeOf(args.offset, args.limit) });
  if (SEARCH_TOOLS.has(name)) return h.search(payload.toolCallId);
  if (name === "disclose_context" && String(args.name ?? "").startsWith("harnix-"))
    return h.command(`harnix skill ${args.name}`, payload.toolCallId);
  return undefined;
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createKiro = (h) => ({
  root: (home) => join(home, ".kiro"),
  find: (root) => h.expand(root, ["sessions", /^[^.]/u, /^sess_/u, "messages.jsonl"]),
  /**
   * `tool_result` pairs with `tool_call` by `toolCallId`; the only working directory is `args.cwd` of a command. A
   * subagent is a `sub_agent_start` record (`orchestrate_subagent` is not counted on top of the starts it causes), and
   * `steering_inclusion` lists the steering documents Kiro loaded on its own.
   */
  parse(text) {
    const { entries, stats } = h.readEntries(text);
    const events = [];
    const workdirs = [];
    for (const entry of entries) {
      const payload = entry?.payload;
      if (payload === undefined || payload === null) continue;
      const event = payload.type === "tool_call" ? callEvent(h, payload) : recordEvent(h, payload);
      if (event !== undefined) events.push(event);
      if (payload.type === "tool_call" && String(payload.toolName).startsWith("execute_")) {
        if (typeof payload.args?.cwd === "string") workdirs.push(payload.args.cwd);
      }
    }
    return h.parsed(events, workdirs, stats);
  },
});
