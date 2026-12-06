import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  antigravityTool,
  claudeResult,
  claudeTool,
  codexPatch,
  codexShell,
  jsonl,
  kiroCall,
  kiroResult,
} from "test/support/audit-fixtures.js";
import type { Event } from "test/support/audit-modules.js";
import { audit } from "test/support/audit-modules.js";

const { AGENTS, UNSUPPORTED, main } = audit;
const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

const parse = (agent: string, text: string) => AGENTS[agent]!.parse(text);
const withoutResults = (events: Event[]) => events.filter((event) => event.kind !== "result");

describe("claude adapter", () => {
  it("reads commands, edits, reads, the Skill tool, results and the working directory", () => {
    const parsed = parse(
      "claude",
      jsonl(
        "not json",
        claudeTool("Bash", { command: "harnix workflow --preflight" }, "t1"),
        claudeResult("t1", '{"ok":false,"error":{"message":"x"}}', true),
        claudeTool("Edit", { file_path: "C:\\repo\\src\\a.ts" }),
        claudeTool("Read", { file_path: "/r/src/b.ts" }),
        claudeTool("Skill", { skill: "harnix-plan" }),
        claudeTool("Task", { description: "scan", prompt: "use repo-map first" }, "t3"),
      ),
    );

    expect(parsed.events[0]).toEqual({ kind: "command", command: "harnix workflow --preflight", callId: "t1" });
    expect(parsed.events[1]).toMatchObject({ kind: "result", callId: "t1", failed: true });
    expect(withoutResults(parsed.events).slice(1)).toEqual([
      { kind: "edit", path: "C:/repo/src/a.ts" },
      { kind: "read", path: "/r/src/b.ts" },
      { kind: "command", command: "harnix skill harnix-plan", callId: undefined },
      { kind: "subagent", promptHasRepoMap: true, callId: "t3" },
    ]);
    expect(parsed.unparsedLines).toBe(1);
    expect(parsed.lines).toBe(7);
    expect(parsed.workdirs).toEqual(["/work/repo"]);
  });

  it("flattens a result made of text blocks and keeps both ends of a long one", () => {
    const long = `${"a".repeat(5000)}END`;
    const parsed = parse("claude", jsonl(claudeResult("t2", [{ type: "text", text: long }], false)));
    const result = parsed.events[0] as Extract<Event, { kind: "result" }>;

    expect(result.length).toBe(5003);
    expect(result.text.endsWith("END")).toBe(true);
    expect(result.text.length).toBeLessThan(3500);
  });
});

describe("antigravity adapter", () => {
  it("reads run_command, write_file, edit_file and read_file, pairing results by order", () => {
    const parsed = parse(
      "antigravity",
      jsonl(
        antigravityTool([
          { name: "run_command", args: { CommandLine: "harnix skill harnix-plan --raw | head -c 3000" } },
          { name: "write_file", args: { Path: "C:\\r\\src\\a.ts" } },
          { name: "edit_file", args: { Path: "/r/src/b.ts" } },
          { name: "read_file", args: { Path: "/r/src/c.ts" } },
        ]),
        { type: "GENERIC", source: "MODEL", content: "result one" },
        { type: "GENERIC", source: "MODEL", content: "result two" },
        { type: "SYSTEM_MESSAGE", source: "SYSTEM", content: "ignored" },
      ),
    );

    expect(withoutResults(parsed.events)).toEqual([
      { kind: "command", command: "harnix skill harnix-plan --raw | head -c 3000", callId: "a1" },
      { kind: "edit", path: "C:/r/src/a.ts" },
      { kind: "edit", path: "/r/src/b.ts" },
      { kind: "read", path: "/r/src/c.ts" },
    ]);
    expect(parsed.events.filter((event) => event.kind === "result")).toHaveLength(2);
    expect(parsed.events.find((event) => event.kind === "result")).toMatchObject({ callId: "a1", text: "result one" });
    expect(parsed.workdirs).toEqual([]);
  });
});

describe("kiro adapter", () => {
  it("reads execute_pwsh and file tools, pairs results by toolCallId and keeps args.cwd", () => {
    const parsed = parse(
      "kiro",
      jsonl(
        kiroCall("execute_pwsh", { command: "harnix workflow --preflight", cwd: "/work/repo" }, "k1"),
        kiroResult("k1", "output", false),
        kiroCall("str_replace", { path: "c:\\r\\src\\a.cs" }),
        kiroCall("fs_write", { path: "/r/src/b.cs" }),
        kiroCall("read_file", { path: "/r/src/c.cs" }),
      ),
    );

    expect(parsed.events).toEqual([
      { kind: "command", command: "harnix workflow --preflight", callId: "k1" },
      { kind: "result", callId: "k1", length: 6, text: "output", failed: false },
      { kind: "edit", path: "c:/r/src/a.cs" },
      { kind: "edit", path: "/r/src/b.cs" },
      { kind: "read", path: "/r/src/c.cs" },
    ]);
    expect(parsed.workdirs).toEqual(["/work/repo"]);
  });
});

describe("codex adapter", () => {
  it("reads shell calls and apply_patch files and stays unverified", () => {
    const parsed = parse("codex", jsonl(codexShell("harnix skill harnix-verify --raw"), codexPatch("src/a.ts")));

    expect(parsed.events).toEqual([
      { kind: "command", command: "harnix skill harnix-verify --raw", callId: "c1" },
      { kind: "edit", path: "src/a.ts" },
    ]);
  });
});

describe("agent table and entry point", () => {
  it("names the agents it reads and the ones it cannot", () => {
    expect(Object.keys(AGENTS)).toEqual(["claude", "antigravity", "kiro", "codex", "opencode"]);
    expect(UNSUPPORTED.map((entry) => entry.agent)).toEqual(["cursor"]);
  });

  it("prints one JSON line with schemaVersion, sampleSize and confidence, and honours --agent", () => {
    const home = mkdtempSync(join(tmpdir(), "harnix-audit-adapters-"));
    directories.push(home);
    mkdirSync(join(home, "repo", ".harnix"), { recursive: true });
    writeFileSync(join(home, "repo", ".harnix", "config.yaml"), "version: 1\n");
    mkdirSync(dirname(join(home, ".claude/projects/p/one.jsonl")), { recursive: true });
    writeFileSync(
      join(home, ".claude/projects/p/one.jsonl"),
      jsonl(claudeTool("Bash", { command: "ls" }, "t", join(home, "repo"))),
    );
    let out = "";

    expect(main(["--home", home, "--agent", "claude"], (text) => (out += text))).toBe(0);

    const report = JSON.parse(out) as {
      schemaVersion: number;
      agents: Record<string, { sampleSize: number; confidence: string }>;
    };
    expect(out.trim().split("\n")).toHaveLength(1);
    expect(report.schemaVersion).toBe(1);
    expect(Object.keys(report.agents)).toEqual(["claude"]);
    expect(report.agents.claude).toMatchObject({ sampleSize: 1, confidence: "low" });
    expect(main(["--home", home, "--agent", "nope"], () => undefined)).toBe(2);
  });

  it("keeps the old script name as a forwarding entry", async () => {
    const forwarded = (await import(new URL("../../../scripts/audit-skill-usage.mjs", import.meta.url).href)) as {
      main: unknown;
    };

    expect(typeof forwarded.main).toBe("function");
  });
});
