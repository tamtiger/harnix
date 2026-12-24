import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

type Run = (command: string, options?: unknown) => { status: number; stderr: string };
const { ensureFreshBuild, tool } = (await import(new URL("../../scripts/exercise-tool.mjs", import.meta.url).href)) as {
  ensureFreshBuild(root: string, run: Run): boolean;
  tool(root: string, cwd: string, args: string[], run: unknown): { output?: unknown };
};

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fakeRoot(cliAge: "missing" | "old" | "new"): string {
  const root = mkdtempSync(join(tmpdir(), "harnix-exercise-root-"));
  roots.push(root);
  mkdirSync(join(root, "src"));
  mkdirSync(join(root, "dist"));
  writeFileSync(join(root, "src", "a.ts"), "x");
  writeFileSync(join(root, "tsdown.config.ts"), "x");
  const past = new Date(Date.now() - 60_000);
  utimesSync(join(root, "src", "a.ts"), past, past);
  utimesSync(join(root, "tsdown.config.ts"), past, past);
  if (cliAge !== "missing") {
    writeFileSync(join(root, "dist", "cli.js"), "x");
    const when = cliAge === "old" ? new Date(Date.now() - 120_000) : new Date();
    utimesSync(join(root, "dist", "cli.js"), when, when);
  }
  return root;
}

describe("scripts/exercise-tool.mjs", () => {
  it("parses the last JSON line of the CLI and tolerates garbage", () => {
    const fake = (stdout: string) => () => ({ status: 0, stdout, stderr: "" });
    expect(tool(".", ".", [], fake('noise\n{"ok":true,"tools":[]}\n')).output).toEqual({
      ok: true,
      tools: [],
    });
    expect(tool(".", ".", [], fake("not json")).output).toBeUndefined();
  });

  it("rebuilds when dist is missing or older than src, and not when it is current", () => {
    const calls: string[][] = [];
    const run = (command: string) => {
      calls.push([command]);
      return { status: 0, stderr: "" };
    };
    expect(ensureFreshBuild(fakeRoot("missing"), run)).toBe(true);
    expect(ensureFreshBuild(fakeRoot("old"), run)).toBe(true);
    expect(ensureFreshBuild(fakeRoot("new"), run)).toBe(false);
    expect(calls).toEqual([["pnpm build"], ["pnpm build"]]);
  });
});
