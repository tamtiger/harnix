import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

type Summary = {
  ok: boolean;
  passed: number;
  failed: number;
  results: { name: string; status: string; error?: string }[];
};
const e2e = (await import(new URL("../../../../src/tools-scripts/e2e-all.mjs", import.meta.url).href)) as {
  parseE2eArgs(argv: string[]): { dir: string; only?: string[]; helpers: string[]; timeout: number };
  listE2eScripts(dir: string, helpers: string[]): string[];
  runAll(options: {
    dir: string;
    names: string[];
    timeout?: number;
    run: (file: string) => Promise<unknown>;
  }): Promise<Summary>;
};

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("e2e-all tool script", () => {
  it("takes the directory, subset, helpers and timeout as parameters", () => {
    expect(e2e.parseE2eArgs(["--dir=web/e2e", "--only", "a,b", "--helpers=h.mjs", "--timeout=30"])).toEqual({
      dir: "web/e2e",
      only: ["a", "b"],
      helpers: ["h.mjs"],
      timeout: 30,
    });
    expect(() => e2e.parseE2eArgs([])).toThrow(/needs --dir/u);
    expect(() => e2e.parseE2eArgs(["--dir=x", "--timeout=0"])).toThrow(/--timeout/u);
    expect(() => e2e.parseE2eArgs(["--dir=x", "--bad=1"])).toThrow(/Unknown option/u);
  });

  it("lists scripts without helper files, sorted", () => {
    const dir = mkdtempSync(join(tmpdir(), "harnix-e2e-"));
    dirs.push(dir);
    mkdirSync(join(dir, "sub"));
    for (const name of ["b.mjs", "a.mjs", "fixture.mjs", "notes.txt"]) writeFileSync(join(dir, name), "");
    expect(e2e.listE2eScripts(dir, ["fixture"])).toEqual(["a", "b"]);
  });

  it("runs every script, keeps going after a failure, and masks the error text", async () => {
    const seen: string[] = [];
    const run = (file: string): Promise<unknown> => {
      seen.push(file.replace(/\\/gu, "/"));
      if (file.includes("bad")) return Promise.reject(new Error("failed with password=hunter2hunter2\nstack"));
      return Promise.resolve(undefined);
    };
    const summary = await e2e.runAll({ dir: "e2e", names: ["bad", "good"], run });
    expect(seen).toEqual(["e2e/bad.mjs", "e2e/good.mjs"]);
    expect(summary).toMatchObject({ ok: false, passed: 1, failed: 1 });
    expect(summary.results[0]?.error).toContain("<masked>");
    expect(summary.results[0]?.error).not.toContain("hunter2");
  });

  it("fails a script that runs past its timeout", async () => {
    const summary = await e2e.runAll({
      dir: "e2e",
      names: ["slow"],
      timeout: 1,
      run: () => new Promise(() => undefined),
    });
    expect(summary.results[0]).toMatchObject({ status: "fail", error: "timed out after 1s" });
  });
});
