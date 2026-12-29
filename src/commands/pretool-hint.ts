/**
 * Pure `PreToolUse` reminder for Claude Code: when the agent is about to search for one identifier with Grep or a
 * recursive `grep`/`rg`, point at `harnix repo-map --refs`. It never blocks, decides no permission and keeps no state,
 * so a wrong guess costs one short line of context and nothing else.
 */

import { SEPARATORS, isLongOutputPipe, tokenize } from "src/commands/pretool-pipe.js";
import { GUARD_REMINDER, matchesGuardRule } from "src/commands/pretool-guard.js";
import { DELEGATION_PREAMBLE } from "src/core/workflow/delegation-hint.js";

export const PRETOOL_EVENT_NAME = "PreToolUse";

/** Claude Code surfaces its subagent tool as `Task` (and some builds as `Agent`); both get the same preamble. */
const SUBAGENT_TOOLS = new Set(["Task", "Agent"]);

/** One identifier of at least three characters; anything with spaces, regex syntax or accents is a text search. */
const SYMBOL = /^[A-Za-z_][A-Za-z0-9_]{2,79}$/u;
/** Keywords and note tags that look like identifiers but name nothing `--refs` could follow. */
const NOT_A_SYMBOL: ReadonlySet<string> = new Set(
  (
    "abstract async await break case catch class const continue default delete else enum export extends false " +
    "finally for from func function implements import interface let namespace new null override package private " +
    "protected public readonly record return sealed static struct super switch this throw true try type typeof " +
    "undefined using var virtual void while yield def elif fn impl lambda match mod pub trait use BUG DEBUG ERROR FIXME HACK INFO NOTE TODO WARNING XXX"
  ).split(" "),
);
const RECURSIVE_GREP_FLAG = /^-[A-Za-z]*[rR][A-Za-z]*$/u;

export function isPreToolUseEvent(value: unknown): boolean {
  return isRecord(value) && value.hook_event_name === PRETOOL_EVENT_NAME;
}

/** A reminder that is worth one line per session: the hook command drops a repeat, this module keeps no state. */
export type OncePerSession = "delegation" | "run-summary";

/** Which once-per-session reminder this event would get, if any. */
export function oncePerSessionKind(event: unknown): OncePerSession | undefined {
  const text = pretoolHintFor(event);
  if (text === undefined) return undefined;
  if (text.includes(RUN_SUMMARY_REMINDER)) return "run-summary";
  return SUBAGENT_TOOLS.has((event as Record<string, string>).tool_name!) ? "delegation" : undefined;
}

/** The JSON document Claude Code reads from stdout, or `undefined` when the call is not a symbol search. */
export function pretoolHintFor(event: unknown): string | undefined {
  if (!isPreToolUseEvent(event)) return undefined;
  const record = event as Record<string, unknown>;
  if (typeof record.tool_name === "string" && SUBAGENT_TOOLS.has(record.tool_name)) {
    return JSON.stringify({
      hookSpecificOutput: {
        hookEventName: PRETOOL_EVENT_NAME,
        additionalContext: `Harnix: paste this preamble into the subagent prompt:\n${DELEGATION_PREAMBLE}`,
      },
    });
  }
  const input = record.tool_input;
  if (!isRecord(input)) return undefined;
  if ((record.tool_name === "Bash" || record.tool_name === "PowerShell") && skillCutByPipe(input.command)) {
    return JSON.stringify({
      hookSpecificOutput: { hookEventName: PRETOOL_EVENT_NAME, additionalContext: SKILL_PIPE_REMINDER },
    });
  }
  const shellTool = record.tool_name === "Bash" || record.tool_name === "PowerShell";
  // A destructive command outranks a symbol search chained with it: one line only, the one that protects data.
  if (shellTool && matchesGuardRule(input.command)) {
    return JSON.stringify({
      hookSpecificOutput: { hookEventName: PRETOOL_EVENT_NAME, additionalContext: GUARD_REMINDER },
    });
  }
  if (shellTool && isLongOutputPipe(input.command)) {
    return JSON.stringify({
      hookSpecificOutput: { hookEventName: PRETOOL_EVENT_NAME, additionalContext: RUN_SUMMARY_REMINDER },
    });
  }
  const symbol = searchedSymbol(record.tool_name, input);
  if (symbol === undefined) return undefined;
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: PRETOOL_EVENT_NAME,
      additionalContext: `Harnix: for a symbol use \`harnix repo-map --refs ${symbol}\` (call sites) or \`--outline <path> --symbol ${symbol} --body\` before Grep or grep -r; Grep stays right for text searches.`,
    },
  });
}

/** Static, without a double quote or a backslash, so the JSON text holds it unchanged. */
export const RUN_SUMMARY_REMINDER =
  "Harnix: `harnix tool run-summary -- <test or build command>` runs it once and returns the exit code, the failing tests and the error lines; a pipe into tail, head or grep hides the exit code and often needs a second run.";
const SKILL_PIPE_REMINDER =
  "Harnix: read a skill whole with `harnix skill <name> --raw` and no head, tail or sed; it ends with `-- end of skill --`, and a cut copy hides rules. Use `--reference <topic>` for one section.";
/** Commands that cut a skill load when piped into (lowercase); `SKILL_CUTTERS` in scripts/audit/metrics/skills.mjs lists the same. */
export const PIPE_CUTTERS: ReadonlySet<string> = new Set(["head", "tail", "sed", "select-object", "more"]);

/** `harnix skill ...` whose output goes straight into head, tail, sed or Select-Object; `2>&1` is not a separator. */
function skillCutByPipe(command: unknown): boolean {
  if (typeof command !== "string" || command.length > 4096) return false;
  const tokens = tokenize(command.replace(/\d*>&\d/gu, " "));
  if (tokens === undefined) return false;
  let segment: string[] = [];
  let previousIsSkill = false;
  for (const token of [...tokens, ";"]) {
    if (!SEPARATORS.has(token)) {
      segment.push(token);
      continue;
    }
    if (previousIsSkill && PIPE_CUTTERS.has((segment[0] ?? "").toLowerCase())) return true;
    previousIsSkill = token === "|" && segment[0] === "harnix" && segment[1] === "skill";
    segment = [];
  }
  return false;
}

/** The identifier a Grep, Bash or PowerShell call searches for, shared with the `PostToolUse` reminder. */
export function searchedSymbol(tool: unknown, input: Record<string, unknown>): string | undefined {
  if (tool === "Grep") return grepToolSymbol(input.pattern);
  if (tool === "Bash") return bashSymbol(input.command);
  return tool === "PowerShell" ? powershellSymbol(input.command) : undefined;
}

function grepToolSymbol(pattern: unknown): string | undefined {
  return typeof pattern === "string" ? symbolOf(pattern) : undefined;
}

function bashSymbol(command: unknown): string | undefined {
  if (typeof command !== "string" || command.length > 4096) return undefined;
  const tokens = tokenize(command);
  if (tokens === undefined) return undefined;
  let segment: string[] = [];
  for (const token of [...tokens, ";"]) {
    if (SEPARATORS.has(token)) {
      const symbol = segmentSymbol(segment);
      if (symbol !== undefined) return symbol;
      segment = [];
    } else segment.push(token);
  }
  return undefined;
}

const SELECT_STRING = new Set(["select-string", "sls"]);
const POWERSHELL_RECURSE = /^-r(?:e(?:c(?:u(?:r(?:s(?:e)?)?)?)?)?)?$/iu;

/**
 * `Select-String` (alias `sls`) over a recursive listing or a wildcard path is the PowerShell form of `grep -r`; a single
 * file stays silent, like a non-recursive `grep`. The pattern is `-Pattern <p>` or the first bare token.
 */
function powershellSymbol(command: unknown): string | undefined {
  if (typeof command !== "string" || command.length > 4096) return undefined;
  const tokens = tokenize(command);
  if (tokens === undefined) return undefined;
  // `git grep` and `rg` search the tree from any shell, with no listing in front of them.
  const shellSearch = bashSymbol(command);
  if (shellSearch !== undefined) return shellSearch;
  const recursive = tokens.some(
    (token) => POWERSHELL_RECURSE.test(token) || token.includes("*") || /^\(?(?:get-childitem|gci|dir)$/iu.test(token),
  );
  if (!recursive) return undefined;
  for (let index = 0; index < tokens.length; index += 1) {
    if (!SELECT_STRING.has(tokens[index]!.toLowerCase())) continue;
    const rest = tokens.slice(index + 1);
    const flag = rest.findIndex((token) => /^-pat(?:t(?:e(?:r(?:n)?)?)?)?$/iu.test(token));
    const pattern = flag >= 0 ? rest[flag + 1] : firstPositional(rest);
    const symbol = pattern === undefined ? undefined : symbolOf(pattern);
    if (symbol !== undefined) return symbol;
  }
  return undefined;
}

const VALUE_PARAMETERS = /^-(?:path|literalpath|include|exclude|context|encoding|filter)$/iu;

/** The first token that is neither a parameter nor the value of a value-taking one. */
function firstPositional(tokens: readonly string[]): string | undefined {
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (VALUE_PARAMETERS.test(token)) index += 1;
    else if (!token.startsWith("-")) return token;
  }
  return undefined;
}

function segmentSymbol(segment: string[]): string | undefined {
  if (segment[0] === "git" && segment[1] === "grep") return gitGrepSymbol(segment.slice(2));
  const [tool, ...rest] = segment;
  if (tool !== "grep" && tool !== "rg") return undefined;
  const flags = rest.filter((token) => token.startsWith("-"));
  if (tool === "grep" && !flags.some((flag) => RECURSIVE_GREP_FLAG.test(flag) || flag === "--recursive")) {
    return undefined;
  }
  const pattern = rest.find((token) => !token.startsWith("-"));
  return pattern === undefined ? undefined : symbolOf(pattern);
}

/** `git grep` searches the whole tree like `grep -r`; the pattern is the first non-flag token, one identifier or nothing. */
const GIT_GREP_VALUE_FLAGS = new Set(["-A", "-B", "-C", "-m", "-f", "--max-depth", "--context"]);

function gitGrepSymbol(rest: readonly string[]): string | undefined {
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index]!;
    if (token === "-e") return rest[index + 1] === undefined ? undefined : symbolOf(rest[index + 1]!);
    if (GIT_GREP_VALUE_FLAGS.has(token)) index += 1;
    else if (!token.startsWith("-")) return symbolOf(token);
  }
  return undefined;
}

function symbolOf(pattern: string): string | undefined {
  const bare = pattern.replace(/^\\b/u, "").replace(/\\b$/u, "");
  return SYMBOL.test(bare) && !NOT_A_SYMBOL.has(bare) ? bare : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
