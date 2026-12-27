import type {
  DesiredGlobalManagedFile,
  GlobalJsonMemberMatcher,
  JsonArrayMemberSelector,
  JsonValue,
  MarkerSelector,
} from "src/core/global/managed-files.js";
import { renderHarnixRules } from "src/templates/harnix/activation.js";
import { globalSkillDesiredFiles } from "src/templates/harnix/global-surface.js";

const begin = "<!-- harnix:begin -->";
const end = "<!-- harnix:end -->";

/** The user-level `~/.claude/CLAUDE.md` never counts as a project `CLAUDE.md`, so the guard lives there even though project `AGENTS.md` is read natively (v2.1.277+). */
export const CLAUDE_GLOBAL_MEMORY_SELECTOR: MarkerSelector = { type: "markers", begin, end };

/**
 * `UserPromptSubmit` groups have no matcher support, so the handler array is
 * the only structural member. Harnix owns exactly one group inside it.
 */
export const CLAUDE_GLOBAL_HOOK_SELECTOR: JsonArrayMemberSelector = {
  type: "json-array-member",
  pointer: "/hooks/UserPromptSubmit",
  memberId: "harnix-context",
};

export const CLAUDE_GLOBAL_CONTEXT_COMMAND = "harnix context --platform claude";

/**
 * `PreToolUse` reminder: one more owned group, same command (the hook branches on `hook_event_name`). It sits in its
 * own array, so its member id never collides with the `UserPromptSubmit` group.
 */
export const CLAUDE_GLOBAL_PRETOOL_SELECTOR: JsonArrayMemberSelector = {
  type: "json-array-member",
  pointer: "/hooks/PreToolUse",
  memberId: "harnix-repo-map-hint",
};

/**
 * `SessionStart` runs once more after a compaction, when the context block sent earlier is gone but the session id is
 * the same; the matcher keeps the group out of every other start.
 */
export const CLAUDE_GLOBAL_COMPACT_SELECTOR: JsonArrayMemberSelector = {
  type: "json-array-member",
  pointer: "/hooks/SessionStart",
  memberId: "harnix-context-compact",
};

/**
 * On Windows a hook without `shell` runs in Git Bash (or in PowerShell when Git Bash is missing), so Harnix names
 * PowerShell there and the hook no longer depends on Git Bash. Every other platform keeps the original handler byte
 * for byte. The `shell` field is documented at https://code.claude.com/docs/en/hooks; the Claude Code version that
 * introduced it is not stated there, so the minimum version stays unverified.
 */
function claudeHookHandler(platform: NodeJS.Platform): JsonValue {
  return platform === "win32"
    ? { command: CLAUDE_GLOBAL_CONTEXT_COMMAND, shell: "powershell", timeout: 5, type: "command" }
    : { command: CLAUDE_GLOBAL_CONTEXT_COMMAND, timeout: 5, type: "command" };
}

export function claudeGlobalPretoolHookGroupFor(platform: NodeJS.Platform): JsonValue {
  return { hooks: [claudeHookHandler(platform)], matcher: "Grep|Bash|PowerShell|Task|Agent" };
}

export function claudeGlobalCompactHookGroupFor(platform: NodeJS.Platform): JsonValue {
  return { hooks: [claudeHookHandler(platform)], matcher: "compact" };
}

export function claudeGlobalContextHookGroupFor(platform: NodeJS.Platform): JsonValue {
  return { hooks: [claudeHookHandler(platform)] };
}

/** The handler as written on a non-Windows platform (the original form). */
export const claudeGlobalPretoolHookGroup: JsonValue = claudeGlobalPretoolHookGroupFor("linux");

export const claudeGlobalMemoryContent = `## Harnix

${renderHarnixRules()}
`;

/** The handler as written on a non-Windows platform (the original form). */
export const claudeGlobalContextHookGroup: JsonValue = claudeGlobalContextHookGroupFor("linux");

/**
 * Root-relative plan for the single `~/.claude` root. Harnix owns only the
 * skill files, one marked block in user memory, and three hook groups; the
 * sign-in session, MCP servers, and project state Claude Code keeps for itself
 * are never part of this plan.
 */
export function claudeGlobalDesiredFiles(platform: NodeJS.Platform = process.platform): DesiredGlobalManagedFile[] {
  return [
    ...globalSkillDesiredFiles("claude-skill"),
    {
      content: claudeGlobalMemoryContent,
      kind: "managed-block",
      path: "CLAUDE.md",
      selector: CLAUDE_GLOBAL_MEMORY_SELECTOR,
      sourceId: "claude-global-memory",
    },
    {
      kind: "json-member",
      member: claudeGlobalContextHookGroupFor(platform),
      memberMatcher: matchesClaudeGlobalContextHookGroup,
      path: "settings.json",
      preserveIfUnmatched: true,
      selector: CLAUDE_GLOBAL_HOOK_SELECTOR,
      sourceId: "claude-global-context-hook",
    },
    {
      kind: "json-member",
      member: claudeGlobalPretoolHookGroupFor(platform),
      memberMatcher: matchesClaudeGlobalPretoolHookGroup,
      path: "settings.json",
      preserveIfUnmatched: true,
      selector: CLAUDE_GLOBAL_PRETOOL_SELECTOR,
      sourceId: "claude-global-pretool-hook",
    },
    {
      kind: "json-member",
      member: claudeGlobalCompactHookGroupFor(platform),
      memberMatcher: matchesClaudeGlobalCompactHookGroup,
      path: "settings.json",
      preserveIfUnmatched: true,
      selector: CLAUDE_GLOBAL_COMPACT_SELECTOR,
      sourceId: "claude-global-compact-hook",
    },
  ];
}

/**
 * The hook command is the only stable signature: matcher, timeout and type are mutable user content, and the group
 * carries no id of its own. An unrelated command group therefore stays unmatched and untouched.
 */
const ownsGroupUnder =
  (own: JsonArrayMemberSelector): GlobalJsonMemberMatcher =>
  (candidate, selector) =>
    selector.memberId === own.memberId &&
    selector.pointer === own.pointer &&
    isJsonRecord(candidate) &&
    Array.isArray(candidate.hooks) &&
    candidate.hooks.some((handler) => isJsonRecord(handler) && handler.command === CLAUDE_GLOBAL_CONTEXT_COMMAND);

export const matchesClaudeGlobalContextHookGroup = ownsGroupUnder(CLAUDE_GLOBAL_HOOK_SELECTOR);
export const matchesClaudeGlobalPretoolHookGroup = ownsGroupUnder(CLAUDE_GLOBAL_PRETOOL_SELECTOR);
export const matchesClaudeGlobalCompactHookGroup = ownsGroupUnder(CLAUDE_GLOBAL_COMPACT_SELECTOR);

/** Registered by `sourceId` for setup, update, uninstall and doctor. */
export const CLAUDE_GLOBAL_MEMBER_MATCHERS: ReadonlyMap<string, GlobalJsonMemberMatcher> = new Map([
  ["claude-global-context-hook", matchesClaudeGlobalContextHookGroup],
  ["claude-global-pretool-hook", matchesClaudeGlobalPretoolHookGroup],
  ["claude-global-compact-hook", matchesClaudeGlobalCompactHookGroup],
]);

function isJsonRecord(value: JsonValue): value is { [key: string]: JsonValue } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
