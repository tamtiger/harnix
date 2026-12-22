import { join } from "node:path";

const EDIT_TOOLS = new Set(["write_file", "edit_file"]);
const NATIVE_EDIT_TOOLS = new Set(["replace_file_content", "multi_replace_file_content", "write_to_file"]);
const REPO_MAP = /repo-map/u;

/** The event of one tool call, or undefined for a tool the audit does not follow. */
function callEvent(h, call, callId) {
  const args = call.args ?? {};
  if (call.name === "run_command") return h.command(args.CommandLine, callId);
  if (EDIT_TOOLS.has(call.name)) return h.edit(args.Path);
  if (NATIVE_EDIT_TOOLS.has(call.name)) return h.edit(args.TargetFile);
  if (call.name === "read_file") return h.read(args.Path, { range: h.rangeOf(args.StartLine, args.EndLine) });
  if (call.name === "view_file") return h.read(args.AbsolutePath, { range: h.rangeOf(args.StartLine, args.EndLine) });
  if (call.name === "grep_search") return h.search(callId);
  if (call.name === "invoke_subagent")
    return h.subagent(REPO_MAP.test(String(args.Prompt ?? "")), callId, {
      isReviewer: h.isReviewerName(`${args.Role ?? ""} ${args.TypeName ?? ""}`),
    });
  if (String(call.name).startsWith("skill_harnix-"))
    return h.command(`harnix skill ${String(call.name).slice("skill_".length)}`, callId);
  return undefined;
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createAntigravity = (h) => ({
  root: (home) => join(home, ".gemini"),
  find: (root) =>
    h.expand(root, ["antigravity-cli", "brain", /^[^.]/u, ".system_generated", "logs", "transcript_full.jsonl"]),
  /**
   * A model message lists its tool calls; one `GENERIC` model entry follows per call, in the same order, so results are
   * paired by position (a transcript carries no call id). There is no working-directory key.
   */
  parse(text) {
    const { entries, stats } = h.readEntries(text);
    const events = [];
    const waiting = [];
    let counter = 0;
    for (const entry of entries) {
      if (entry?.type === "GENERIC" && entry.source === "MODEL" && typeof entry.content === "string") {
        events.push(h.result(waiting.shift(), entry.content, false));
        continue;
      }
      for (const call of Array.isArray(entry?.tool_calls) ? entry.tool_calls : []) {
        counter += 1;
        const callId = `a${counter}`;
        waiting.push(callId);
        const event = callEvent(h, call, callId);
        if (event !== undefined) events.push(event);
      }
    }
    return h.parsed(events, [], stats);
  },
});
