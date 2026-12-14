import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { useToolWorkspace } from "test/support/tool-run.js";
import type { ToolProcessRunner } from "src/utils/tool-process.js";

const workspace = useToolWorkspace();

const report = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    module: "alpha",
    sourcePaths: ["src/a.ts"],
    responsibilities: ["Holds a"],
    dependencies: [],
    entryPoints: [{ path: "src/a.ts", symbols: ["a"] }],
    facts: [{ claim: "a is 1", evidence: "src/a.ts:1" }],
    inferences: [],
    unknowns: [],
    confidence: "high",
    ...overrides,
  });

function project() {
  const ws = workspace();
  ws.write(".harnix/config.yaml", "version: 2\n");
  ws.write("src/a.ts", "export const a = 1;\n");
  return ws;
}

const git =
  (commit: string, status: string): ToolProcessRunner =>
  (_executable, args) =>
    Promise.resolve({
      exitCode: 0,
      output: args[0] === "rev-parse" ? `${commit}\n` : status,
      timedOut: false,
      durationMs: 1,
    });

const noGit: ToolProcessRunner = () =>
  Promise.resolve({ exitCode: 128, output: "not a repo", timedOut: false, durationMs: 1 });

describe("harnix tool knowledge save", () => {
  it("writes the entry with the commit and the dirty flag Git reports for the source paths", async () => {
    const ws = project();
    const result = await ws.run(["knowledge", "save"], { stdin: report(), runProcess: git("abc123", " M src/a.ts\n") });
    expect(result.exitCode).toBe(0);
    expect(result.output).toMatchObject({ ok: true, action: "save", module: "alpha", sources: 1 });
    const entry = JSON.parse(readFileSync(join(ws.cwd, ".harnix/cache/knowledge/alpha.json"), "utf8")) as Record<
      string,
      unknown
    >;
    expect(entry).toMatchObject({ schemaVersion: 1, commitSha: "abc123", dirty: true });
    expect(String(entry.savedAt)).toMatch(/^\d{4}-\d{2}-\d{2}T/u);
  });

  it("still saves without Git", async () => {
    const ws = project();
    const result = await ws.run(["knowledge", "save"], { stdin: report(), runProcess: noGit });
    expect(result.exitCode).toBe(0);
    const entry = JSON.parse(readFileSync(join(ws.cwd, ".harnix/cache/knowledge/alpha.json"), "utf8")) as Record<
      string,
      unknown
    >;
    expect(entry).not.toHaveProperty("commitSha");
  });

  it("refuses an invalid report with the reason and writes nothing", async () => {
    const ws = project();
    await expect(
      ws.run(["knowledge", "save"], {
        stdin: report({ facts: [{ claim: "c", evidence: "nope" }] }),
        runProcess: noGit,
      }),
    ).rejects.toThrow(/path:line/u);
    await expect(ws.run(["knowledge", "save"], { stdin: "not json", runProcess: noGit })).rejects.toThrow(/JSON/u);
    expect(existsSync(join(ws.cwd, ".harnix/cache/knowledge"))).toBe(false);
  });

  it("says the report is too large instead of calling it invalid JSON", async () => {
    const ws = project();
    await expect(
      ws.run(["knowledge", "save"], { stdin: report({ pad: "x".repeat(1024 * 1024 + 1) }), runProcess: noGit }),
    ).rejects.toThrow(/larger than 1 MiB/u);
  });

  it("needs an initialized project", async () => {
    const ws = workspace();
    ws.write("src/a.ts", "x");
    await expect(ws.run(["knowledge", "save"], { stdin: report(), runProcess: noGit })).rejects.toThrow(/initialized/u);
  });
});

describe("harnix tool knowledge list and remove", () => {
  it("lists entries with their status and counts, and starts no process", async () => {
    const ws = project();
    await ws.run(["knowledge", "save"], { stdin: report(), runProcess: noGit });
    ws.write("src/a.ts", "export const a = 2;\n");
    const result = await ws.run(["knowledge", "list"]);
    expect(result.output).toMatchObject({
      ok: true,
      action: "list",
      counts: { fresh: 0, stale: 1, invalid: 0 },
      knowledge: [{ module: "alpha", status: "stale", reason: "changed-files", changed: ["src/a.ts"] }],
    });
  });

  it("lists nothing for a project without entries", async () => {
    expect((await project().run(["knowledge", "list"])).output).toMatchObject({ ok: true, knowledge: [] });
  });

  it("removes one entry and refuses an unknown action, a missing module and a traversing name", async () => {
    const ws = project();
    await ws.run(["knowledge", "save"], { stdin: report(), runProcess: noGit });
    await expect(ws.run(["knowledge", "remove", "../src/a"])).rejects.toThrow(/module/u);
    await expect(ws.run(["knowledge", "remove"])).rejects.toThrow(/module/u);
    await expect(ws.run(["knowledge", "remove", "nope"])).rejects.toThrow(/alpha/u);
    await expect(ws.run(["knowledge", "wipe"])).rejects.toThrow(/save, list or remove/u);
    expect((await ws.run(["knowledge", "remove", "alpha"])).output).toMatchObject({
      ok: true,
      removed: ".harnix/cache/knowledge/alpha.json",
    });
    expect(existsSync(join(ws.cwd, "src/a.ts"))).toBe(true);
  });
});
