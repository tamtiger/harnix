import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { audit } from "test/support/audit-modules.js";
import {
  makeHome,
  OPENCODE_SQLITE,
  writeOpenCodeDatabase,
  writeOpenCodeV2Database,
} from "test/support/audit-fixtures.js";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function project(): { home: string; repo: string } {
  const home = makeHome({});
  directories.push(home);
  const repo = join(home, "repo");
  mkdirSync(join(repo, ".harnix"), { recursive: true });
  writeFileSync(join(repo, ".harnix", "config.yaml"), "version: 1\n");
  return { home, repo };
}

describe.skipIf(OPENCODE_SQLITE === undefined)("opencode adapter", () => {
  function seed(home: string, repo: string): string {
    const path = join(home, ".local", "share", "opencode", "opencode.db");
    writeOpenCodeDatabase(path, [
      {
        id: "main",
        directory: repo,
        parts: [
          {
            type: "tool",
            tool: "bash",
            callID: "m1",
            state: { status: "completed", input: { command: "harnix repo-map --refs Foo" }, output: "ok" },
          },
          {
            type: "tool",
            tool: "read",
            callID: "m2",
            state: { status: "completed", input: { filePath: join(repo, "src/a.ts") }, output: "body" },
          },
          {
            type: "tool",
            tool: "edit",
            callID: "m3",
            state: { status: "completed", input: { filePath: join(repo, "src/b.ts") } },
          },
          {
            type: "tool",
            tool: "grep",
            callID: "m4",
            state: { status: "completed", input: { pattern: "Foo" }, output: "hit" },
          },
          {
            type: "tool",
            tool: "task",
            callID: "m5",
            state: { status: "completed", input: { prompt: "collect with repo-map please" }, output: "done" },
          },
          {
            type: "tool",
            tool: "task",
            callID: "m6",
            state: { status: "completed", input: { prompt: "just read everything" }, output: "done" },
          },
          {
            type: "tool",
            tool: "task",
            callID: "m7",
            state: { status: "error", input: { prompt: "x" }, error: { message: "boom" } },
          },
          {
            type: "tool",
            tool: "skill",
            callID: "m8",
            state: { status: "completed", input: { name: "harnix-plan" }, output: "" },
          },
        ],
      },
      {
        id: "child",
        parentId: "main",
        directory: repo,
        parts: [
          {
            type: "tool",
            tool: "bash",
            callID: "c1",
            state: { status: "completed", input: { command: "harnix repo-map --query payment" }, output: "ok" },
          },
          {
            type: "tool",
            tool: "glob",
            callID: "c2",
            state: { status: "completed", input: { pattern: "**/*.ts" }, output: "files" },
          },
        ],
      },
      {
        id: "outside",
        directory: join(home, "plain"),
        parts: [
          {
            type: "tool",
            tool: "bash",
            callID: "o1",
            state: { status: "completed", input: { command: "harnix workflow --finish" }, output: "{}" },
          },
        ],
      },
    ]);
    return path;
  }

  it("reads tool parts, marks child sessions, filters other repositories and never stores a prompt", () => {
    const { home, repo } = project();
    const path = seed(home, repo);

    const parsed = audit.AGENTS.opencode!.parseFile!(path);

    expect(parsed.workdirs).toEqual([repo]);
    expect(parsed.lines).toBe(10);
    const commands = parsed.events.filter((event) => event.kind === "command");
    expect(commands.map((event) => event.command)).toEqual([
      "harnix repo-map --refs Foo",
      "harnix skill harnix-plan",
      "harnix repo-map --query payment",
    ]);
    expect(commands[2]).toMatchObject({ child: true });
    const posix = (path: string) => path.replaceAll("\\", "/");
    expect(parsed.events.find((event) => event.kind === "read")).toMatchObject({ path: posix(join(repo, "src/a.ts")) });
    expect(parsed.events.find((event) => event.kind === "edit")).toMatchObject({ path: posix(join(repo, "src/b.ts")) });
    const searches = parsed.events.filter((event) => event.kind === "search");
    expect(searches).toHaveLength(2);
    expect(searches[1]).toMatchObject({ child: true });
    const subagents = parsed.events.filter((event) => event.kind === "subagent");
    expect(subagents.map((event) => event.promptHasRepoMap)).toEqual([true, false, false]);
    expect(parsed.events.find((event) => event.kind === "result" && event.callId === "m7")).toMatchObject({
      failed: true,
    });
    expect(JSON.stringify(parsed)).not.toContain("collect with repo-map");
    expect(JSON.stringify(parsed)).not.toContain("just read everything");
    expect(JSON.stringify(parsed)).not.toContain("harnix workflow --finish");
  });

  const shell = (command: string) => ({
    type: "tool",
    id: command,
    name: "shell",
    state: { status: "completed", input: { command }, content: [{ type: "text", text: "ok" }] },
  });

  it("reads the newer tables with their own tool names, in message order", () => {
    const { home, repo } = project();
    const path = join(home, ".local", "share", "opencode", "opencode.db");
    const tool = (name: string, input: object, state: object = { status: "completed" }) => ({
      type: "tool",
      id: `${name}-id`,
      name,
      state: { ...state, input },
    });
    writeOpenCodeV2Database(path, [
      {
        id: "main",
        directory: repo,
        parts: [
          shell("harnix repo-map --refs Foo"),
          tool("read", { path: join(repo, "src/a.ts") }),
          tool("subagent", { prompt: "collect with repo-map please" }),
          tool("edit", { path: join(repo, "src/b.ts") }, { status: "error", error: { type: "x", message: "boom" } }),
          shell("harnix workflow --preflight"),
        ],
      },
    ]);

    const parsed = audit.AGENTS.opencode!.parseFile!(path);

    expect(parsed.events.filter((event) => event.kind === "command").map((event) => event.command)).toEqual([
      "harnix repo-map --refs Foo",
      "harnix workflow --preflight",
    ]);
    const posix = (value: string) => value.replaceAll("\\", "/");
    expect(parsed.events.find((event) => event.kind === "read")).toMatchObject({ path: posix(join(repo, "src/a.ts")) });
    expect(parsed.events.find((event) => event.kind === "edit")).toMatchObject({ path: posix(join(repo, "src/b.ts")) });
    expect(parsed.events.find((event) => event.kind === "subagent")).toMatchObject({ promptHasRepoMap: true });
    expect(parsed.events.find((event) => event.kind === "result" && event.callId === "edit-id")).toMatchObject({
      failed: true,
    });
    expect(JSON.stringify(parsed)).not.toContain("collect with repo-map");
  });

  it("reads a session kept in both layouts once", () => {
    const { home, repo } = project();
    const path = join(home, ".local", "share", "opencode", "opencode.db");
    const old = (id: string, command: string) => ({
      id,
      directory: repo,
      parts: [{ type: "tool", tool: "bash", callID: id, state: { status: "completed", input: { command } } }],
    });
    writeOpenCodeDatabase(path, [old("both", "harnix status"), old("old-only", "harnix doctor")]);
    writeOpenCodeV2Database(path, [{ id: "both", directory: repo, updatedAt: 2000, parts: [shell("harnix mem")] }]);

    const parsed = audit.AGENTS.opencode!.parseFile!(path);

    expect(parsed.events.filter((event) => event.kind === "command").map((event) => event.command)).toEqual([
      "harnix doctor",
      "harnix mem",
    ]);
  });

  it("keeps only sessions written since the given instant", () => {
    const { home, repo } = project();
    const path = seed(home, repo);

    const parsed = audit.AGENTS.opencode!.parseFile!(path, 1001);

    expect(parsed.workdirs).toEqual([repo]);
    expect(parsed.lines).toBe(2);
    expect(parsed.events.filter((event) => event.kind === "command").map((event) => event.command)).toEqual([
      "harnix repo-map --query payment",
    ]);
    expect(parsed.events.some((event) => event.kind === "subagent")).toBe(false);
  });

  it("sums the delegation counters through the entry point and keeps the report clean", () => {
    const { home, repo } = project();
    seed(home, repo);
    let out = "";

    expect(audit.main(["--home", home, "--agent", "opencode"], (text) => (out += text))).toBe(0);

    const report = JSON.parse(out) as {
      agents: {
        opencode: { sampleSize: number; counters: Record<string, unknown>; rates: Record<string, unknown> };
      };
      unsupported: { agent: string }[];
    };
    expect(report.agents.opencode.sampleSize).toBe(1);
    expect(report.agents.opencode.counters).toMatchObject({
      subagentPrompts: 3,
      subagentPromptsWithRepoMap: 1,
      childRepoMapCalls: 1,
      childSearchCalls: 1,
      mainBulkReads: 1,
      delegationRefLoaded: 0,
      initEpicCommands: 0,
    });
    expect(report.agents.opencode.rates).toMatchObject({
      subagentPromptHasRepoMap: { n: 1, d: 3, rate: 0.333, confidence: "low" },
      childRepoMapShare: { n: 1, d: 2, rate: 0.5 },
    });
    expect(report.unsupported.map((entry) => entry.agent)).toEqual(["cursor"]);
    expect(out).not.toContain(repo);
  });
});
