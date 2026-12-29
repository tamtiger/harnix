/**
 * Pure reading of a Kiro or Antigravity `PostToolUse` event: was that tool call a search for one identifier, and in
 * which session? Neither host shows a model what a hook prints before a tool runs unless the call is denied, so the
 * reminder follows the first search instead and is written for the next one.
 */

import { searchedSymbol } from "src/commands/pretool-hint.js";
import type { PlatformId } from "src/core/platform/registry.js";

export const POSTTOOL_EVENT_NAME = "PostToolUse";

export function isPostToolUseEvent(value: unknown): boolean {
  return isRecord(value) && [value.hook_event_name, value.hookEventName].includes(POSTTOOL_EVENT_NAME);
}

/** The session or conversation id of a symbol search, or `undefined` for every other event. */
export function symbolSearchSession(platform: PlatformId, event: unknown): string | undefined {
  if (!isRecord(event) || !isPostToolUseEvent(event)) return undefined;
  if (platform === "kiro") return kiroSearched(event) ? nonEmpty(event.session_id) : undefined;
  if (platform === "antigravity") return antigravitySearched(event) ? nonEmpty(event.conversationId) : undefined;
  return undefined;
}

function kiroSearched(event: Record<string, unknown>): boolean {
  const input = event.tool_input;
  if (!isRecord(input)) return false;
  // `execute_pwsh` also goes through the PowerShell reader, which reads `grep`, `rg` and `git grep` like a shell.
  if (event.tool_name === "execute_pwsh") return searchedSymbol("PowerShell", input) !== undefined;
  if (event.tool_name === "execute_bash") return searchedSymbol("Bash", input) !== undefined;
  if (event.tool_name !== "grep_search") return false;
  return searchedSymbol("Grep", { pattern: input.pattern ?? input.query }) !== undefined;
}

function antigravitySearched(event: Record<string, unknown>): boolean {
  const call = event.toolCall;
  if (!isRecord(call) || !isRecord(call.args)) return false;
  // The shell behind `run_command` follows the operating system; the PowerShell reader covers both.
  if (call.name === "run_command")
    return searchedSymbol("PowerShell", { command: call.args.CommandLine }) !== undefined;
  if (call.name !== "grep_search") return false;
  return searchedSymbol("Grep", { pattern: call.args.Query ?? call.args.query ?? call.args.pattern }) !== undefined;
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
