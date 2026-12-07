import { rmSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { antigravityTool, claudeResult, claudeTool, jsonl, kiroCall, makeHome } from "test/support/audit-fixtures.js";
import type { Event } from "test/support/audit-modules.js";
import { audit } from "test/support/audit-modules.js";

const { AGENTS } = audit;
const homes: string[] = [];
afterEach(() => {
  for (const home of homes.splice(0)) rmSync(home, { recursive: true, force: true });
});

const parse = (agent: string, text: string) => AGENTS[agent]!.parse(text);
const without = (events: Event[], kind: string) => events.filter((event) => event.kind !== kind);
const kiroEvent = (payload: object) => ({ payload });

describe("claude adapter: only assistant records count (ac-1)", () => {
  it("ignores a tool_use repeated in api-request records", () => {
    const call = { type: "tool_use", id: "t1", name: "Read", input: { file_path: "/r/a.ts" } };
    const lines = ["api-request", "api-request-blob", "api-request-shape"].map((type) => ({
      type,
      message: { content: [call] },
    }));
    const parsed = parse("claude", jsonl(claudeTool("Read", { file_path: "/r/a.ts" }, "t1"), ...lines));

    expect(parsed.events).toEqual([{ kind: "read", path: "/r/a.ts" }]);
  });
});

describe("claude adapter: subagent transcripts (ac-2)", () => {
  const main = jsonl(
    claudeTool("Agent", { subagent_type: "general-purpose", prompt: "scan" }, "ag1"),
    claudeTool("Read", { file_path: "/r/main.ts" }, "m1"),
  );
  const child = jsonl(
    claudeTool("Bash", { command: "harnix repo-map --query x" }, "c1"),
    claudeResult("c1", "ok", false),
    claudeTool("Read", { file_path: "/r/child.ts" }, "c2"),
    claudeTool("Edit", { file_path: "/r/child-edit.ts" }, "c3"),
    claudeTool("Grep", { pattern: "x" }, "c4"),
  );

  it("reads <session>/subagents/agent-*.jsonl as child events and leaves the child edits out", () => {
    const home = makeHome({
      ".claude/projects/p1/s1.jsonl": main,
      ".claude/projects/p1/s1/subagents/agent-a1.jsonl": child,
      ".claude/projects/p1/s1/subagents/agent-a1.meta.json": "{}",
    });
    homes.push(home);

    const files = AGENTS.claude!.find!(join(home, ".claude"));
    expect(files).toEqual([join(home, ".claude", "projects", "p1", "s1.jsonl")]);

    const parsed = AGENTS.claude!.parseFile!(files[0]!);
    const reads = parsed.events.filter((event) => event.kind === "read");
    expect(reads).toEqual([
      { kind: "read", path: "/r/main.ts" },
      { kind: "read", path: "/r/child.ts", child: true },
    ]);
    expect(parsed.events.some((event) => event.kind === "edit")).toBe(false);
    expect(parsed.events).toContainEqual({
      kind: "command",
      command: "harnix repo-map --query x",
      callId: "c1",
      child: true,
    });
    expect(parsed.events).toContainEqual({ kind: "search", callId: "c4", child: true });
  });

  it("works without a subagents directory and marks a reviewer subagent", () => {
    const home = makeHome({
      ".claude/projects/p1/s2.jsonl": jsonl(
        claudeTool("Agent", { subagent_type: "typescript-reviewer", prompt: "review" }, "r1"),
        claudeTool("Agent", { subagent_type: "pr-test-analyzer", prompt: "x" }, "r2"),
        claudeTool("Task", { subagent_type: "general-purpose", prompt: "x" }, "r3"),
      ),
    });
    homes.push(home);

    const parsed = AGENTS.claude!.parseFile!(join(home, ".claude", "projects", "p1", "s2.jsonl"));
    expect(parsed.events.map((event) => (event as { isReviewer?: boolean }).isReviewer)).toEqual([
      true,
      true,
      undefined,
    ]);
  });
});

describe("kiro adapter: native tools (ac-3)", () => {
  it("maps reads, searches, skill disclosure, sub_agent_start and steering", () => {
    const parsed = parse(
      "kiro",
      jsonl(
        kiroCall("read_files", { path: "/r/a.ts", offset: 10, limit: 50 }, "k1"),
        kiroCall("read_files", { path: "/r/a.ts" }, "k2"),
        kiroCall("grep_search", { query: "x" }, "k3"),
        kiroCall("file_search", { query: "y" }, "k4"),
        kiroCall("list_directory", { path: "/r" }, "k5"),
        kiroCall("disclose_context", { name: "harnix-plan" }, "k6"),
        kiroCall("disclose_context", { name: "other-skill" }, "k7"),
        kiroCall("orchestrate_subagent", { task: "t", stages: [{ name: "a", prompt_template: "repo-map" }] }, "k8"),
        kiroEvent({ type: "sub_agent_start", subAgentName: "code-reviewer", prompt: "check with harnix repo-map" }),
        kiroEvent({ type: "sub_agent_start", subAgentName: "context-gatherer", prompt: "find it" }),
        kiroEvent({ type: "steering_inclusion", documents: ["file:///h/.kiro/steering/harnix.md", "other.md"] }),
        kiroEvent({ type: "steering_inclusion", documents: ["file:///h/.kiro/steering/other.md"] }),
      ),
    );

    expect(without(parsed.events, "result")).toEqual([
      { kind: "read", path: "/r/a.ts", range: "10:50" },
      { kind: "read", path: "/r/a.ts" },
      { kind: "search", callId: "k3" },
      { kind: "search", callId: "k4" },
      { kind: "command", command: "harnix skill harnix-plan", callId: "k6" },
      { kind: "subagent", promptHasRepoMap: true, isReviewer: true, callId: undefined },
      { kind: "subagent", promptHasRepoMap: false, callId: undefined },
      { kind: "steering" },
    ]);
  });
});

describe("antigravity adapter: native tools (ac-4)", () => {
  it("maps views with a line range, searches, edits, subagents and skill tools, and keeps results paired", () => {
    const parsed = parse(
      "antigravity",
      jsonl(
        antigravityTool([
          { name: "view_file", args: { AbsolutePath: "/r/a.cs", StartLine: 1, EndLine: 40 } },
          { name: "view_file", args: { AbsolutePath: "/r/a.cs", StartLine: 41, EndLine: 80 } },
          { name: "grep_search", args: { Query: "x" } },
          { name: "replace_file_content", args: { TargetFile: "/r/b.cs" } },
          { name: "multi_replace_file_content", args: { TargetFile: "/r/c.cs" } },
          { name: "write_to_file", args: { TargetFile: "/r/d.cs" } },
          { name: "invoke_subagent", args: { Prompt: "use harnix repo-map", Role: "code reviewer" } },
          { name: "invoke_subagent", args: { Prompt: "scan", Role: "explorer" } },
          { name: "skill_harnix-implement", args: {} },
          { name: "run_command", args: { CommandLine: "harnix status --summary" } },
        ]),
        ...Array.from({ length: 10 }, (_, at) => ({ type: "GENERIC", source: "MODEL", content: `r${at}` })),
      ),
    );

    const calls = without(parsed.events, "result");
    expect(calls).toEqual([
      { kind: "read", path: "/r/a.cs", range: "1:40" },
      { kind: "read", path: "/r/a.cs", range: "41:80" },
      { kind: "search", callId: "a3" },
      { kind: "edit", path: "/r/b.cs" },
      { kind: "edit", path: "/r/c.cs" },
      { kind: "edit", path: "/r/d.cs" },
      { kind: "subagent", promptHasRepoMap: true, isReviewer: true, callId: "a7" },
      { kind: "subagent", promptHasRepoMap: false, callId: "a8" },
      { kind: "command", command: "harnix skill harnix-implement", callId: "a9" },
      { kind: "command", command: "harnix status --summary", callId: "a10" },
    ]);
    const last = parsed.events.filter((event) => event.kind === "result").at(-1);
    expect(last).toMatchObject({ callId: "a10", text: "r9" });
  });
});
