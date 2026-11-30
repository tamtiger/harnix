import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

interface Summary {
  skills: string[];
  references: string[];
  truncatedLoads: number;
  productEdits: number;
  preflight: boolean;
}

interface AgentReport {
  sessions: number;
  skillLoads: Record<string, number>;
  referenceLoads: Record<string, number>;
  truncatedLoads: number;
  sessionsEditingWithoutPreflight: number;
  sessionsWithoutAnySkill: number;
}

interface Report {
  agents: Record<string, AgentReport>;
  unsupported: { agent: string; reason: string }[];
}

type Event = { kind: "command"; command: string } | { kind: "edit"; path: string };

const { AGENTS, summarize, auditHome, main } = (await import(
  new URL("../../scripts/audit-skill-usage.mjs", import.meta.url).href
)) as {
  AGENTS: Record<string, { events(text: string): Event[] }>;
  summarize(events: Event[]): Summary;
  auditHome(home: string, options: { agents?: string[]; limit?: number }): Report;
  main(argv: string[], write: (text: string) => void): number;
};

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

const jsonl = (...lines: unknown[]) => lines.map((line) => JSON.stringify(line)).join("\n");

const claudeTool = (name: string, input: object) => ({
  type: "assistant",
  message: { content: [{ type: "tool_use", name, input }] },
});
const antigravityTool = (name: string, args: object) => ({ source: "MODEL", tool_calls: [{ name, args }] });
const kiroTool = (toolName: string, args: object) => ({ payload: { type: "tool_call", toolName, args } });
const codexShell = (command: string) => ({
  type: "response_item",
  payload: { type: "function_call", name: "shell", arguments: JSON.stringify({ command: ["bash", "-lc", command] }) },
});
const codexPatch = (path: string) => ({
  type: "response_item",
  payload: {
    type: "custom_tool_call",
    name: "apply_patch",
    input: `*** Begin Patch\n*** Update File: ${path}\n@@\n-a\n+b\n*** End Patch`,
  },
});

describe("agent adapters", () => {
  it("reads Claude Code tool calls and the Skill tool", () => {
    const events = AGENTS.claude!.events(
      jsonl(
        "not json",
        claudeTool("Bash", { command: "harnix workflow --preflight" }),
        claudeTool("Edit", { file_path: "C:\\repo\\src\\a.ts" }),
      ),
    );

    expect(events).toEqual([
      { kind: "command", command: "harnix workflow --preflight" },
      { kind: "edit", path: "C:/repo/src/a.ts" },
    ]);
    expect(AGENTS.claude!.events(jsonl(claudeTool("Skill", { skill: "harnix-plan" })))).toEqual([
      { kind: "command", command: "harnix skill harnix-plan" },
    ]);
  });

  it("reads Antigravity run_command, write_file and edit_file", () => {
    const events = AGENTS.antigravity!.events(
      jsonl(
        antigravityTool("run_command", { CommandLine: "harnix skill harnix-plan --raw | head -c 3000" }),
        antigravityTool("write_file", { Path: "C:\\r\\src\\a.ts" }),
        antigravityTool("edit_file", { Path: "/r/src/b.ts" }),
        antigravityTool("read_file", { Path: "/r/src/c.ts" }),
      ),
    );

    expect(events).toEqual([
      { kind: "command", command: "harnix skill harnix-plan --raw | head -c 3000" },
      { kind: "edit", path: "C:/r/src/a.ts" },
      { kind: "edit", path: "/r/src/b.ts" },
    ]);
  });

  it("reads Kiro execute_pwsh and its file-writing tools", () => {
    const events = AGENTS.kiro!.events(
      jsonl(
        kiroTool("execute_pwsh", { command: "harnix workflow --preflight" }),
        kiroTool("str_replace", { path: "c:\\r\\src\\a.cs" }),
        kiroTool("fs_write", { path: "/r/src/b.cs" }),
        kiroTool("read_file", { path: "/r/src/c.cs" }),
      ),
    );

    expect(events).toEqual([
      { kind: "command", command: "harnix workflow --preflight" },
      { kind: "edit", path: "c:/r/src/a.cs" },
      { kind: "edit", path: "/r/src/b.cs" },
    ]);
  });

  it("reads Codex shell calls and apply_patch files", () => {
    const events = AGENTS.codex!.events(jsonl(codexShell("harnix skill harnix-verify --raw"), codexPatch("src/a.ts")));

    expect(events).toEqual([
      { kind: "command", command: "harnix skill harnix-verify --raw" },
      { kind: "edit", path: "src/a.ts" },
    ]);
  });
});

describe("summarize", () => {
  it("reads loaded skills and references, cut loads, preflight and product edits", () => {
    const summary = summarize([
      { kind: "command", command: "harnix workflow --preflight" },
      { kind: "command", command: "harnix skill harnix-plan --raw | head -c 3000" },
      { kind: "command", command: "harnix skill harnix-implement --raw" },
      { kind: "command", command: "harnix skill harnix-implement --reference brownfield" },
      { kind: "edit", path: "C:/repo/src/a.ts" },
      { kind: "edit", path: "C:/repo/.harnix/tasks/x/plan.md" },
    ]);

    expect(summary).toEqual({
      skills: ["harnix-plan", "harnix-implement"],
      references: ["harnix-implement:brownfield"],
      truncatedLoads: 1,
      productEdits: 1,
      preflight: true,
    });
  });
});

function fakeHome(): string {
  const home = mkdtempSync(join(tmpdir(), "harnix-audit-test-"));
  directories.push(home);
  const put = (relative: string, text: string) => {
    mkdirSync(dirname(join(home, relative)), { recursive: true });
    writeFileSync(join(home, relative), text);
  };
  put(
    ".claude/projects/p/one.jsonl",
    jsonl(
      claudeTool("Bash", { command: "harnix workflow --preflight" }),
      claudeTool("Bash", { command: "harnix skill harnix-plan --raw | head -c 3000" }),
      claudeTool("Edit", { file_path: "/r/src/a.ts" }),
    ),
  );
  put(".claude/projects/p/two.jsonl", jsonl(claudeTool("Edit", { file_path: "/r/src/b.ts" })));
  put(".claude/projects/p/three.jsonl", jsonl(claudeTool("Bash", { command: "ls" })));
  put(
    ".kiro/sessions/h/sess_1/messages.jsonl",
    jsonl(kiroTool("execute_pwsh", { command: "harnix skill harnix-debug --raw" })),
  );
  put(
    ".gemini/antigravity-cli/brain/b1/.system_generated/logs/transcript_full.jsonl",
    jsonl(antigravityTool("write_file", { Path: "/r/src/a.ts" })),
  );
  put(".codex/sessions/2026/11/30/rollout-1.jsonl", jsonl(codexShell("harnix workflow --preflight")));
  return home;
}

describe("auditHome and main", () => {
  it("reports each agent on its own and names the agents it cannot read", () => {
    const report = auditHome(fakeHome(), {});

    expect(report.agents.claude).toMatchObject({
      sessions: 3,
      skillLoads: { "harnix-plan": 1 },
      referenceLoads: {},
      truncatedLoads: 1,
      sessionsEditingWithoutPreflight: 1,
      sessionsWithoutAnySkill: 2,
    });
    expect(report.agents.kiro).toMatchObject({ sessions: 1, skillLoads: { "harnix-debug": 1 } });
    expect(report.agents.antigravity).toMatchObject({ sessions: 1, sessionsEditingWithoutPreflight: 1 });
    expect(report.agents.codex).toMatchObject({ sessions: 1, sessionsEditingWithoutPreflight: 0 });
    expect(report.unsupported.map((entry) => entry.agent)).toEqual(["opencode", "cursor"]);
  });

  it("limits the sessions per agent and honours --agent", () => {
    const home = fakeHome();

    expect(auditHome(home, { limit: 1 }).agents.claude!.sessions).toBe(1);
    expect(Object.keys(auditHome(home, { agents: ["kiro"] }).agents)).toEqual(["kiro"]);
  });

  it("prints one JSON line without a machine path and rejects an unknown agent", () => {
    const home = fakeHome();
    let out = "";
    expect(main(["--home", home, "--limit", "5"], (text) => (out += text))).toBe(0);

    expect(out.trim().split("\n")).toHaveLength(1);
    expect(JSON.parse(out).agents.claude.sessions).toBe(3);
    expect(out).not.toContain(home);
    expect(main(["--home", home, "--agent", "nope"], () => undefined)).toBe(2);
    expect(main(["--home", join(home, "missing")], () => undefined)).toBe(0);
  });
});
