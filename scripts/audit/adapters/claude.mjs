import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const REPO_MAP = /repo-map/u;
const SUBAGENT_FILE = /^agent-.+\.jsonl$/u;
const MAX_SUBAGENT_FILES = 200;
const MAX_SUBAGENT_BYTES = 64 * 1024 * 1024;

const flatten = (content) =>
  Array.isArray(content)
    ? content.map((block) => (typeof block?.text === "string" ? block.text : "")).join("\n")
    : String(content ?? "");

/**
 * The event of one assistant `tool_use` block, or undefined for a tool the audit does not follow. `options.child` marks
 * a subagent transcript: its edits stay out (their order against the main session's skill loads would mean nothing).
 */
function toolEvent(h, block, options) {
  const input = block.input ?? {};
  if (block.name === "Bash" || block.name === "PowerShell") return h.command(input.command, block.id, options);
  if (options.child !== true && (block.name === "Edit" || block.name === "Write")) return h.edit(input.file_path);
  if (options.child !== true && block.name === "NotebookEdit") return h.edit(input.notebook_path);
  if (block.name === "Read") {
    const range = h.rangeOf(input.offset, input.limit);
    return h.read(input.file_path, { ...options, range });
  }
  // A Glob lists files and is not a content search, so it has no shape and stays out of `symbolSearchShare`.
  if (block.name === "Glob") return h.search(block.id, options);
  if (block.name === "Grep")
    return [h.search(block.id, options), h.searchShape(h.shapeOfPattern(input.pattern), block.id, options)];
  if (block.name === "Task" || block.name === "Agent")
    return h.subagent(REPO_MAP.test(String(input.prompt ?? "")), block.id, {
      ...options,
      isReviewer: h.isReviewerName(input.subagent_type),
    });
  if (block.name === "Skill" && String(input.skill ?? "").startsWith("harnix-"))
    return h.command(`harnix skill ${input.skill}`, undefined, options);
  return undefined;
}

/** The text a hook gave the model: its `content`, or the `additionalContext` of the JSON it printed (`PreToolUse`). */
function hookText(attachment) {
  if (typeof attachment.content === "string" && attachment.content !== "") return attachment.content;
  try {
    return String(JSON.parse(attachment.stdout)?.hookSpecificOutput?.additionalContext ?? "");
  } catch {
    return "";
  }
}

/**
 * A `hook_success` attachment whose output is a Harnix reminder; the text is read only to tell it from another tool's
 * hook. The `hook_additional_context` record of the same emission is left out, so one reminder counts once.
 */
function hookReminder(h, entry) {
  const attachment = entry?.attachment;
  if (attachment?.type !== "hook_success") return undefined;
  return hookText(attachment).startsWith("Harnix") ? h.hook(attachment.hookEvent) : undefined;
}

/**
 * Subagent transcripts of one session file: `<session>/subagents/agent-*.jsonl` next to `<session>.jsonl`. At most
 * `MAX_SUBAGENT_FILES` files and none over `MAX_SUBAGENT_BYTES`, the same kind of cap the audit puts on a main file.
 */
function subagentFiles(sessionFile) {
  const directory = join(sessionFile.slice(0, -".jsonl".length), "subagents");
  try {
    return readdirSync(directory)
      .filter((name) => SUBAGENT_FILE.test(name))
      .sort()
      .slice(0, MAX_SUBAGENT_FILES)
      .map((name) => join(directory, name))
      .filter((file) => statSync(file).size <= MAX_SUBAGENT_BYTES);
  } catch {
    return [];
  }
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createClaude = (h) => {
  /** Only `assistant` records carry the calls: the same `tool_use` also sits in `api-request*` records. */
  function parse(text, options = {}) {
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
              ? toolEvent(h, block, options)
              : undefined;
        if (Array.isArray(event)) events.push(...event);
        else if (event !== undefined) events.push(event);
      }
      const reminder = hookReminder(h, entry);
      if (reminder !== undefined) events.push(reminder);
    }
    return h.parsed(events, workdirs, stats);
  }

  return {
    root: (home, env) => env.CLAUDE_CONFIG_DIR ?? join(home, ".claude"),
    find: (root) => h.expand(root, ["projects", /^[^.]/u, /\.jsonl$/u]),
    parse,
    /** The session and its subagents as one session: the subagent events follow the main ones and carry `child`. */
    parseFile(path) {
      const main = parse(readFileSync(path, "utf8"));
      const events = [...main.events];
      const workdirs = [...main.workdirs];
      let lines = main.lines;
      let unparsedLines = main.unparsedLines;
      for (const file of subagentFiles(path)) {
        const child = parse(readFileSync(file, "utf8"), { child: true });
        events.push(...child.events);
        workdirs.push(...child.workdirs);
        lines += child.lines;
        unparsedLines += child.unparsedLines;
      }
      return { events, workdirs: [...new Set(workdirs)], lines, unparsedLines };
    },
  };
};
