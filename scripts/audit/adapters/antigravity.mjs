import { join } from "node:path";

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
        if (call.name === "run_command") events.push(h.command(call.args?.CommandLine, callId));
        else if (call.name === "write_file" || call.name === "edit_file") events.push(h.edit(call.args?.Path));
        else if (call.name === "read_file") events.push(h.read(call.args?.Path));
      }
    }
    return h.parsed(events, [], stats);
  },
});
