import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { runToolProcess, type ToolProcessRunner } from "src/utils/tool-process.js";
import { useToolWorkspace, type ToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const RULES = `schemaVersion: 1
rules:
  - id: core-no-commands
    reason: Lõi không phụ thuộc lệnh
    files: ["src/core/**"]
    forbidImport: ["src/commands/**"]
`;
function project(rules: string | undefined = RULES): ToolWorkspace {
  const ws = workspace();
  ws.write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  if (rules !== "") ws.write(".harnix/spec/rules.yaml", rules);
  ws.write("src/core/a.ts", 'import "yaml";\n');
  ws.write("src/commands/run.ts", "");
  return ws;
}
/** Kept apart so that the check for parent imports in test files does not take a fixture for one. */
const UP = "..";
const BAD = `import "yaml";\nimport "${UP}/commands/run.js";\n`;

describe("harnix tool rules", () => {
  it("goes from clean to a violation and back", async () => {
    const ws = project();
    expect(await ws.run(["rules"])).toMatchObject({ exitCode: 0, output: { ok: true, rules: 1, checkedFiles: 1 } });
    ws.write("src/core/a.ts", BAD);
    const { output, exitCode } = await ws.run(["rules"]);
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({
      ok: false,
      violationCount: 1,
      violations: [
        {
          rule: "core-no-commands",
          file: "src/core/a.ts",
          line: 2,
          found: "../commands/run.js",
          reason: "Lõi không phụ thuộc lệnh",
        },
      ],
      next: expect.stringMatching(/only the user decides/u) as string,
    });
    ws.write("src/core/a.ts", "");
    expect((await ws.run(["rules"])).exitCode).toBe(0);
  });

  it("explains a missing file with a sample and never creates it; a wrong file names the rule", async () => {
    const ws = project("");
    await expect(ws.run(["rules"])).rejects.toThrow(
      /has no \.harnix\/spec\/rules\.yaml[\s\S]*ask the user first[\s\S]*forbidImport/u,
    );
    expect(existsSync(join(ws.cwd, ".harnix", "spec", "rules.yaml"))).toBe(false);
    ws.write(".harnix/spec/rules.yaml", RULES.replace("reason:", "why:"));
    await expect(ws.run(["rules"])).rejects.toThrow(/rules\[0\] \(core-no-commands\): unknown field "why"/u);
    await expect(workspace().run(["rules"])).rejects.toThrow(/needs an initialized project/u);
  });

  it("checks named files and folders, from a subdirectory too", async () => {
    const ws = project();
    ws.write("src/core/a.ts", BAD);
    ws.write("src/core/sub/b.ts", BAD.replace("../commands", "../../commands"));
    expect((await ws.run(["rules", "src/core/sub"])).output).toMatchObject({ checkedFiles: 1, violationCount: 1 });
    expect((await ws.run(["rules", "a.ts"], { cwd: join(ws.cwd, "src/core") })).output).toMatchObject({
      checkedFiles: 1,
    });
    expect((await ws.run(["rules", "src/commands"])).output).toMatchObject({ ok: true, checkedFiles: 0 });
    await expect(ws.run(["rules", "missing"])).rejects.toThrow(/File not found: missing/u);
    await expect(ws.run(["rules", "../x"])).rejects.toThrow(/outside the working directory/u);
    ws.write(".gitignore", "out/\n");
    ws.write("out/x.ts", "");
    await expect(ws.run(["rules", "out"])).rejects.toThrow(/Nothing to check in out/u);
  });

  it("covers what Git covers: a tracked file that is also ignored, not one ignored by a folder above", async () => {
    const ws = project();
    const app = (path: string, text: string) => ws.write(`app/${path}`, text);
    app(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
    app(".harnix/spec/rules.yaml", RULES);
    app("src/core/kept.ts", BAD);
    app("src/core/gen/x.ts", BAD);
    ws.write(".gitignore", "gen/\nkept.ts\n");
    const git = (...args: string[]) => execFileSync("git", args, { cwd: ws.cwd });
    git("init", "-q");
    git("add", "-f", "app/src/core/kept.ts");
    expect((await ws.run(["rules"], { cwd: join(ws.cwd, "app"), runProcess: runToolProcess })).output).toMatchObject({
      checkedFiles: 1,
      violations: [{ file: "src/core/kept.ts" }],
    });
  });

  it("checks only changed files with --changed, and fails when Git cannot name them", async () => {
    const ws = project();
    ws.write("src/core/a.ts", BAD);
    ws.write("src/core/b.ts", BAD);
    const git: ToolProcessRunner = (_executable, args) =>
      Promise.resolve({
        exitCode: 0,
        output: args.includes("ls-files") ? "src/core/b.ts\0" : "README.md\0",
        timedOut: false,
        durationMs: 1,
      });
    expect((await ws.run(["rules", "--changed"], { runProcess: git })).output).toMatchObject({
      checkedFiles: 1,
      violations: [{ file: "src/core/b.ts" }],
    });
    const failing: ToolProcessRunner = () =>
      Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 });
    await expect(ws.run(["rules", "--changed"], { runProcess: failing })).rejects.toThrow(
      /could not list the changed files/u,
    );
  });

  it.each([
    ["an unread language", "src/core/x.go", "package a", "", /forbidImport reads JavaScript/u],
    ["a rule that covers nothing", "README.md", "", "src/cor/**", /cover no file/u],
    ["an unfinished comment", "src/core/x.ts", "/*", "", /not checked, so it is not clean/u],
  ])("exits 1 for %s", async (_name, path, content, files, next) => {
    const ws = project(files === "" ? RULES : RULES.replace("src/core/**", files));
    ws.write(path, content);
    expect(await ws.run(["rules"])).toMatchObject({
      exitCode: 1,
      output: { ok: false, next: expect.stringMatching(next) as string },
    });
  });
});
