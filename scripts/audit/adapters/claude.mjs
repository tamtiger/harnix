import { join } from "node:path";

const REPO_MAP = /repo-map/u;

const flatten = (content) =>
  Array.isArray(content)
    ? content.map((block) => (typeof block?.text === "string" ? block.text : "")).join("\n")
    : String(content ?? "");

/** The event of one assistant `tool_use` block, or undefined for a tool the audit does not follow. */
function toolEvent(h, block) {
  const input = block.input ?? {};
  if (block.name === "Bash" || block.name === "PowerShell") return h.command(input.command, block.id);
  if (block.name === "Edit" || block.name === "Write") return h.edit(input.file_path);
  if (block.name === "NotebookEdit") return h.edit(input.notebook_path);
  if (block.name === "Read") return h.read(input.file_path);
  if (block.name === "Task" || block.name === "Agent")
    return h.subagent(REPO_MAP.test(String(input.prompt ?? "")), block.id);
  if (block.name === "Skill" && String(input.skill ?? "").startsWith("harnix-"))
    return h.command(`harnix skill ${input.skill}`, undefined);
  return undefined;
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createClaude = (h) => ({
  root: (home, env) => env.CLAUDE_CONFIG_DIR ?? join(home, ".claude"),
  find: (root) => h.expand(root, ["projects", /^[^.]/u, /\.jsonl$/u]),
  parse(text) {
    const { entries, stats } = h.readEntries(text);
    const events = [];
    const workdirs = [];
    for (const entry of entries) {
      if (typeof entry?.cwd === "string") workdirs.push(entry.cwd);
      const content = Array.isArray(entry?.message?.content) ? entry.message.content : [];
      for (const block of content) {
        const event =
          entry.type === "user" && block?.type === "tool_result"
            ? h.result(block.tool_use_id, flatten(block.content), block.is_error)
            : entry.type === "assistant" && block?.type === "tool_use"
              ? toolEvent(h, block)
              : undefined;
        if (event !== undefined) events.push(event);
      }
    }
    return h.parsed(events, workdirs, stats);
  },
});
