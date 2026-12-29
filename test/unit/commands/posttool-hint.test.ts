import { describe, expect, it } from "vitest";

import { isPostToolUseEvent, symbolSearchSession } from "src/commands/posttool-hint.js";

const kiro = (tool: string, input: unknown, session: unknown = "s1") => ({
  hook_event_name: "PostToolUse",
  session_id: session,
  tool_name: tool,
  tool_input: input,
});
const antigravity = (name: string, args: unknown, id: unknown = "c1") => ({
  hookEventName: "PostToolUse",
  conversationId: id,
  toolCall: { name, args },
});

describe("isPostToolUseEvent", () => {
  it("recognizes both spellings of the event name and nothing else", () => {
    expect(isPostToolUseEvent({ hook_event_name: "PostToolUse" })).toBe(true);
    expect(isPostToolUseEvent({ hookEventName: "PostToolUse" })).toBe(true);
    expect(isPostToolUseEvent({ hook_event_name: "PreToolUse" })).toBe(false);
    expect(isPostToolUseEvent(undefined)).toBe(false);
  });
});

describe("symbolSearchSession", () => {
  it.each([
    ["kiro", kiro("execute_pwsh", { command: "Get-ChildItem -Recurse | Select-String holds_stock" }), "s1"],
    ["kiro", kiro("execute_bash", { command: "rg holds_stock" }), "s1"],
    ["kiro", kiro("grep_search", { pattern: "holds_stock" }), "s1"],
    ["antigravity", antigravity("run_command", { CommandLine: "grep -rn holds_stock ." }), "c1"],
    ["antigravity", antigravity("grep_search", { Query: "holds_stock" }), "c1"],
  ] as const)("%s reports the session of a symbol search", (platform, event, session) => {
    expect(symbolSearchSession(platform, event)).toBe(session);
  });

  it.each([
    ["kiro", kiro("execute_pwsh", { command: "echo hello" })],
    ["kiro", kiro("fs_read", { command: "grep -rn holds_stock" })],
    ["kiro", kiro("execute_bash", null)],
    ["kiro", kiro("execute_bash", { command: "rg holds_stock" }, 7)],
    ["antigravity", antigravity("view_file", { CommandLine: "rg holds_stock" })],
    ["antigravity", antigravity("run_command", null)],
    ["antigravity", antigravity("run_command", { CommandLine: "rg holds_stock" }, "")],
    ["codex", kiro("execute_bash", { command: "rg holds_stock" })],
    ["kiro", { ...kiro("execute_bash", { command: "rg holds_stock" }), hook_event_name: "PreToolUse" }],
  ] as const)("%s stays undefined for case %#", (platform, event) => {
    expect(symbolSearchSession(platform, event)).toBeUndefined();
  });
});
