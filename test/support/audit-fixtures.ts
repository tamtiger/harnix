import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Builders for the transcript lines of every agent the audit reads. Shared by the audit tests. */
export const jsonl = (...lines: unknown[]): string =>
  lines.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n");

export const claudeTool = (name: string, input: object, id = "tool-id", cwd = "/work/repo") => ({
  type: "assistant",
  cwd,
  message: { content: [{ type: "tool_use", id, name, input }] },
});

export const claudeResult = (id: string, content: string | object[], isError: boolean) => ({
  type: "user",
  cwd: "/work/repo",
  message: { content: [{ type: "tool_result", tool_use_id: id, content, is_error: isError }] },
});

export const antigravityTool = (calls: { name: string; args: object }[]) => ({
  type: "PLANNER_RESPONSE",
  source: "MODEL",
  tool_calls: calls,
});

let kiroCounter = 0;
export const kiroCall = (toolName: string, args: object, toolCallId = `kc${(kiroCounter += 1)}`) => ({
  payload: { type: "tool_call", toolName, toolCallId, args },
});
export const kiroResult = (toolCallId: string, content: string, failed: boolean) => ({
  payload: { type: "tool_result", toolCallId, content, success: !failed },
});

export const codexShell = (command: string) => ({
  type: "response_item",
  payload: {
    type: "function_call",
    name: "shell",
    call_id: "c1",
    arguments: JSON.stringify({ command: ["bash", "-lc", command] }),
  },
});
export const codexPatch = (path: string) => ({
  type: "response_item",
  payload: {
    type: "custom_tool_call",
    name: "apply_patch",
    input: `*** Begin Patch\n*** Update File: ${path}\n@@\n-a\n+b\n*** End Patch`,
  },
});

/** A disposable home with the given transcripts; returns its path (the caller removes it). */
export function makeHome(files: Record<string, string>): string {
  const home = mkdtempSync(join(tmpdir(), "harnix-audit-test-"));
  for (const [relative, text] of Object.entries(files)) {
    mkdirSync(dirname(join(home, relative)), { recursive: true });
    writeFileSync(join(home, relative), text);
  }
  return home;
}
