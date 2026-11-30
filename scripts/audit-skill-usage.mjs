#!/usr/bin/env node
// Reads local agent transcripts and reports how agents used Harnix skills. Read-only, no network, no telemetry.
// Usage: node scripts/audit-skill-usage.mjs [--agent claude|antigravity|kiro|codex ...] [--limit N] [--home <dir>]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_COMMAND = /harnix\s+skill\s+(harnix-[a-z-]+)([^|&;\n]*)/u;
const REFERENCE_FLAG = /--reference\s+([a-z-]+)/u;
const CUT_AFTER_SKILL = /harnix\s+skill\s+[^|\n]*\|\s*(?:head|tail|Select-Object|more)\b/u;
const PREFLIGHT = /harnix\s+workflow\b[^|\n]*--preflight/u;
const PATCH_FILE = /^\*\*\* (?:Update|Add|Delete) File: (.+)$/gmu;
const MAX_FILES_PER_AGENT = 2000;

const normalize = (path) =>
  String(path ?? "")
    .split("\\")
    .join("/");
const isProductFile = (path) => path.length > 0 && !/(^|\/)\.harnix\//u.test(path);
const command = (text) => ({ kind: "command", command: String(text ?? "") });
const edit = (path) => ({ kind: "edit", path: normalize(path) });

function* lines(text) {
  for (const line of text.split("\n")) {
    if (line.length === 0) continue;
    try {
      yield JSON.parse(line);
    } catch {
      // A broken or partial line is skipped, never an error.
    }
  }
}

const claudeEvents = (text) => {
  const events = [];
  for (const entry of lines(text)) {
    const content = entry?.message?.content;
    if (entry?.type !== "assistant" || !Array.isArray(content)) continue;
    for (const block of content) {
      if (block?.type !== "tool_use") continue;
      const input = block.input ?? {};
      if (block.name === "Bash" || block.name === "PowerShell") events.push(command(input.command));
      else if (block.name === "Edit" || block.name === "Write") events.push(edit(input.file_path));
      else if (block.name === "NotebookEdit") events.push(edit(input.notebook_path));
      else if (block.name === "Skill" && String(input.skill ?? "").startsWith("harnix-"))
        events.push(command(`harnix skill ${input.skill}`));
    }
  }
  return events;
};

const antigravityEvents = (text) => {
  const events = [];
  for (const entry of lines(text)) {
    for (const call of Array.isArray(entry?.tool_calls) ? entry.tool_calls : []) {
      if (call.name === "run_command") events.push(command(call.args?.CommandLine));
      else if (call.name === "write_file" || call.name === "edit_file") events.push(edit(call.args?.Path));
    }
  }
  return events;
};

const KIRO_EDIT_TOOLS = new Set(["str_replace", "fs_write", "fs_append", "delete_file"]);
const kiroEvents = (text) => {
  const events = [];
  for (const entry of lines(text)) {
    const payload = entry?.payload;
    if (payload?.type !== "tool_call") continue;
    if (String(payload.toolName).startsWith("execute_")) events.push(command(payload.args?.command));
    else if (KIRO_EDIT_TOOLS.has(payload.toolName)) events.push(edit(payload.args?.path));
  }
  return events;
};

function codexCommand(argumentsText) {
  try {
    const parsed = JSON.parse(argumentsText);
    const argv = parsed.command ?? parsed.cmd;
    return Array.isArray(argv) ? String(argv.at(-1) ?? "") : String(argv ?? "");
  } catch {
    return "";
  }
}

const codexEvents = (text) => {
  const events = [];
  for (const entry of lines(text)) {
    const payload = entry?.type === "response_item" ? entry.payload : undefined;
    if (payload === undefined) continue;
    if (payload.type === "function_call" && /^(shell|exec_command|container\.exec)$/u.test(String(payload.name)))
      events.push(command(codexCommand(payload.arguments)));
    else if (payload.type === "custom_tool_call" && payload.name === "apply_patch")
      for (const match of String(payload.input ?? "").matchAll(PATCH_FILE)) events.push(edit(match[1]));
  }
  return events;
};

/** Directory shapes below the agent root: a string matches one name, a RegExp matches the names that fit it. */
function expand(base, segments) {
  let level = [base];
  for (const segment of segments) {
    const next = [];
    for (const directory of level) {
      let names = [];
      try {
        names = readdirSync(directory);
      } catch {
        continue;
      }
      for (const name of names)
        if (typeof segment === "string" ? name === segment : segment.test(name)) next.push(join(directory, name));
    }
    level = next;
  }
  return level;
}

export const AGENTS = {
  claude: {
    root: (home, env) => env.CLAUDE_CONFIG_DIR ?? join(home, ".claude"),
    find: (root) => expand(root, ["projects", /^[^.]/u, /\.jsonl$/u]),
    events: claudeEvents,
  },
  antigravity: {
    root: (home) => join(home, ".gemini"),
    find: (root) =>
      expand(root, ["antigravity-cli", "brain", /^[^.]/u, ".system_generated", "logs", "transcript_full.jsonl"]),
    events: antigravityEvents,
  },
  kiro: {
    root: (home) => join(home, ".kiro"),
    find: (root) => expand(root, ["sessions", /^[^.]/u, /^sess_/u, "messages.jsonl"]),
    events: kiroEvents,
  },
  codex: {
    // The rollout layout follows the documented ~/.codex/sessions/YYYY/MM/DD files; it was not checked on a real session.
    root: (home, env) => env.CODEX_HOME ?? join(home, ".codex"),
    find: (root) => expand(root, ["sessions", /^\d+$/u, /^\d+$/u, /^\d+$/u, /^rollout-.*\.jsonl$/u]),
    events: codexEvents,
  },
};

export const UNSUPPORTED = [
  {
    agent: "opencode",
    reason: "sessions live in a SQLite database (opencode.db); reading it needs a native module this script avoids",
  },
  { agent: "cursor", reason: "no readable on-disk session transcript format is known to this script" },
];

/** Summarizes one session's events: skills and references loaded, loads cut by a pipe, preflight, product edits. */
export function summarize(events) {
  const summary = { skills: [], references: [], truncatedLoads: 0, productEdits: 0, preflight: false };
  for (const event of events) {
    if (event.kind === "edit") {
      if (isProductFile(event.path)) summary.productEdits += 1;
      continue;
    }
    if (PREFLIGHT.test(event.command)) summary.preflight = true;
    const loaded = SKILL_COMMAND.exec(event.command);
    if (loaded === null) continue;
    const reference = REFERENCE_FLAG.exec(loaded[2]);
    if (reference === null) summary.skills.push(loaded[1]);
    else summary.references.push(`${loaded[1]}:${reference[1]}`);
    if (CUT_AFTER_SKILL.test(event.command)) summary.truncatedLoads += 1;
  }
  return summary;
}

const bump = (counts, key) => {
  counts[key] = (counts[key] ?? 0) + 1;
};

function auditAgent(agent, root, limit) {
  const report = {
    sessions: 0,
    skillLoads: {},
    referenceLoads: {},
    truncatedLoads: 0,
    sessionsEditingWithoutPreflight: 0,
    sessionsWithoutAnySkill: 0,
  };
  if (!existsSync(root)) return report;
  const newest = agent
    .find(root)
    .slice(0, MAX_FILES_PER_AGENT)
    .flatMap((path) => {
      try {
        return [{ path, modified: statSync(path).mtimeMs }];
      } catch {
        return [];
      }
    })
    .sort((left, right) => right.modified - left.modified)
    .slice(0, limit);
  for (const file of newest) {
    const summary = summarize(agent.events(readFileSync(file.path, "utf8")));
    report.sessions += 1;
    for (const skill of summary.skills) bump(report.skillLoads, skill);
    for (const reference of summary.references) bump(report.referenceLoads, reference);
    report.truncatedLoads += summary.truncatedLoads;
    if (summary.productEdits > 0 && !summary.preflight) report.sessionsEditingWithoutPreflight += 1;
    if (summary.skills.length === 0 && summary.references.length === 0) report.sessionsWithoutAnySkill += 1;
  }
  return report;
}

/** Audits the newest `limit` sessions of each agent below `home`. Paths never reach the report. */
export function auditHome(home, options = {}, env = {}) {
  const names = options.agents ?? Object.keys(AGENTS);
  const agents = {};
  for (const name of names) agents[name] = auditAgent(AGENTS[name], AGENTS[name].root(home, env), options.limit ?? 20);
  return {
    agents,
    unsupported: UNSUPPORTED,
    ...(names.includes("codex") ? { unverified: ["codex"] } : {}),
  };
}

function values(argv, name) {
  const found = [];
  for (let at = 0; at < argv.length; at += 1)
    if (argv[at] === name && argv[at + 1] !== undefined) found.push(argv[at + 1]);
  return found;
}

export function main(argv = process.argv.slice(2), write = (text) => process.stdout.write(text)) {
  const agents = values(argv, "--agent");
  const unknown = agents.filter((name) => !Object.hasOwn(AGENTS, name));
  if (unknown.length > 0) {
    process.stderr.write(
      `audit-skill-usage: unknown agent ${unknown.join(", ")}; choose from ${Object.keys(AGENTS).join(", ")}\n`,
    );
    return 2;
  }
  const explicitHome = values(argv, "--home")[0];
  const limit = Number(values(argv, "--limit")[0] ?? "20");
  const report = auditHome(
    resolve(explicitHome ?? homedir()),
    { ...(agents.length > 0 ? { agents } : {}), limit: Number.isInteger(limit) && limit > 0 ? limit : 20 },
    explicitHome === undefined ? process.env : {},
  );
  write(`${JSON.stringify(report)}\n`);
  return 0;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
