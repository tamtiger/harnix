import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { runToolProcess, type ToolProcessRunner } from "src/utils/tool-process.js";
import { useToolWorkspace, type ToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const outside: string[] = [];
afterEach(() => {
  for (const directory of outside.splice(0)) rmSync(directory, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]): string =>
  execFileSync(
    "git",
    [
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.safecrlf=false",
      ...args,
    ],
    {
      cwd,
      encoding: "utf8",
    },
  );

const BROKEN = "exports.max = (a, b) => a;\n";
const FIXED = "exports.max = (a, b) => (a > b ? a : b);\n";
const TEST =
  'const { max } = require("./src/max.js");\nif (max(1, 2) !== 2) { console.error("max is wrong"); process.exit(1); }\n';

/** A committed bug, a fix in the working tree, and a new test the repository does not know yet. */
function repository(ws: ToolWorkspace): void {
  ws.write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
  ws.write(".gitignore", "node_modules/\nsecret.txt\n");
  ws.write("src/max.js", BROKEN);
  git(ws.cwd, "init", "-q");
  git(ws.cwd, "add", "-A");
  git(ws.cwd, "commit", "-qm", "bug");
  ws.write("src/max.js", FIXED);
  ws.write("max.test.js", TEST);
  ws.write("secret.txt", "ignored");
}

/** Every file of the working tree with its content, except what Git itself keeps. */
function snapshot(directory: string, prefix = ""): Record<string, string> {
  const found: Record<string, string> = {};
  for (const entry of readdirSync(join(directory, prefix), { withFileTypes: true })) {
    const path = `${prefix}${entry.name}`;
    if (path === ".git" || path === ".harnix/tmp") continue;
    if (entry.isDirectory()) Object.assign(found, snapshot(directory, `${path}/`));
    else found[path] = entry.isFile() ? readFileSync(join(directory, path), "utf8") : "link";
  }
  return found;
}

const copies = (ws: ToolWorkspace): string[] => {
  const temporary = join(ws.cwd, ".harnix", "tmp");
  return existsSync(temporary) ? readdirSync(temporary) : [];
};

const prove = (ws: ToolWorkspace, args: string[], runProcess: ToolProcessRunner = runToolProcess, stdin = "") =>
  ws.run(["prove-test", ...args], { runProcess, stdin });

const command = ["--", "node", "max.test.js"];
type Result = { name: string; caught: boolean | null; tail: string[]; hint?: string; reason?: string };
const results = (output: Record<string, unknown>) => output.results as Result[];

describe("harnix tool prove-test", () => {
  it("says a test catches the bug that --revert brings back, and leaves the working tree as it was", async () => {
    const ws = workspace();
    repository(ws);
    const before = { files: snapshot(ws.cwd), status: git(ws.cwd, "status", "--porcelain") };

    const { output, exitCode } = await prove(ws, ["--revert", "src/max.js", ...command]);

    expect(exitCode).toBe(0);
    expect(output).toMatchObject({ ok: true, baseline: { exitCode: 0 } });
    expect(results(output)).toEqual([expect.objectContaining({ name: "revert src/max.js", caught: true })]);
    expect(results(output)[0]!.tail.join("\n")).toContain("max is wrong");
    expect({ files: snapshot(ws.cwd), status: git(ws.cwd, "status", "--porcelain") }).toEqual(before);
    expect(copies(ws)).toEqual([]);
  });

  it("says a test that checks nothing did not catch it", async () => {
    const ws = workspace();
    repository(ws);
    ws.write("max.test.js", 'require("./src/max.js");\n');
    const { output, exitCode } = await prove(ws, ["--revert", "src/max.js", ...command]);
    expect(exitCode).toBe(1);
    expect(results(output)[0]).toMatchObject({ caught: false, hint: expect.stringContaining("outside the copy") });
  });

  it("tries each --swap alone, from a file or a pipe", async () => {
    const ws = workspace();
    repository(ws);
    const swaps = [
      { file: "src/max.js", find: "a > b", replace: "a < b", name: "wrong way" },
      { file: "src/max.js", find: "a > b", replace: "a >= b" },
    ];
    ws.write("swaps.json", JSON.stringify(swaps));
    const { output } = await prove(ws, ["--swap", "swaps.json", ...command]);
    expect(results(output).map(({ name, caught }) => [name, caught])).toEqual([
      ["wrong way", true],
      ["swap 2 in src/max.js", false],
    ]);
    const piped = await prove(ws, ["--swap", "-", ...command], runToolProcess, JSON.stringify(swaps[0]));
    expect(piped.exitCode).toBe(0);
  });

  it("concludes nothing when the unchanged copy already fails", async () => {
    const ws = workspace();
    repository(ws);
    ws.write("max.test.js", 'require("left-pad-that-is-missing");\n');
    const { output, exitCode } = await prove(ws, ["--revert", "src/max.js", ...command]);
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({ reason: "baseline-red", hint: expect.stringContaining("--link") });
    expect(output.results).toBeUndefined();
  });

  it("sees an ignored directory only through --link, and deleting the copy keeps its content", async () => {
    const ws = workspace();
    repository(ws);
    ws.write("node_modules/dep/index.js", "module.exports = 2;\n");
    ws.write(
      "max.test.js",
      'const { existsSync } = require("node:fs");\nif (existsSync("secret.txt") || !existsSync("node_modules/dep/index.js")) process.exit(3);\n' +
        TEST,
    );
    const without = await prove(ws, ["--revert", "src/max.js", ...command]);
    expect(without.output).toMatchObject({ reason: "baseline-red", baseline: { exitCode: 3 } });
    const linked = await prove(ws, ["--revert", "src/max.js", "--link", "node_modules", ...command]);
    expect(linked.output).toMatchObject({ ok: true });
    expect(readFileSync(join(ws.cwd, "node_modules/dep/index.js"), "utf8")).toContain("2");
    expect(copies(ws)).toEqual([]);
  });

  it("keeps the working tree and removes the copy after a timeout and after a runner error", async () => {
    const ws = workspace();
    repository(ws);
    ws.write(
      "max.test.js",
      'if (require("node:fs").readFileSync("src/max.js", "utf8").includes("=> a;")) setInterval(() => {}, 1000);\n',
    );
    const before = snapshot(ws.cwd);
    const slow = await prove(ws, ["--revert", "src/max.js", "--timeout", "2", ...command]);
    expect(slow.exitCode).toBe(1);
    expect(results(slow.output)[0]).toMatchObject({ caught: null, reason: "timeout" });
    const broken: ToolProcessRunner = (executable, args, options) =>
      executable === "git" ? runToolProcess(executable, args, options) : Promise.reject(new Error("no such program"));
    await expect(prove(ws, ["--revert", "src/max.js", ...command], broken)).rejects.toThrow("no such program");
    expect(snapshot(ws.cwd)).toEqual(before);
    expect(copies(ws)).toEqual([]);
  });

  it("runs in the same subdirectory of the copy", async () => {
    const ws = workspace();
    repository(ws);
    ws.write("src/own.test.js", 'if (require("./max.js").max(1, 2) !== 2) process.exit(1);\n');
    const inner: ToolWorkspace = { ...ws, cwd: join(ws.cwd, "src") };
    const seen: string[] = [];
    const spy: ToolProcessRunner = (executable, args, options) => {
      if (executable === "node") seen.push(options.cwd);
      return runToolProcess(executable, args, options);
    };
    const { output } = await inner.run(["prove-test", "--revert", "max.js", "--", "node", "own.test.js"], {
      runProcess: spy,
      cwd: inner.cwd,
    });
    expect(output).toMatchObject({ ok: true });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatch(/\.harnix.tmp.pt-\d+-[0-9a-f]+.src$/u);
  });

  it("refuses a path that leaves the working directory, also through a junction", async () => {
    const ws = workspace();
    repository(ws);
    const elsewhere = mkdtempSync(join(tmpdir(), "harnix-prove-outside-"));
    outside.push(elsewhere);
    mkdirSync(join(ws.cwd, "node_modules"));
    symlinkSync(elsewhere, join(ws.cwd, "node_modules", "out"), "junction");
    for (const args of [
      ["--revert", "../x.js"],
      ["--revert", "node_modules/out/x.js"],
      ["--revert", "src/max.js", "--link", "node_modules/out"],
      ["--revert", "src/max.js", "--link", ".."],
      ["--swap", "../swaps.json"],
    ])
      await expect(prove(ws, [...args, ...command]), args.join(" ")).rejects.toThrow(/outside the working directory/u);
    expect(copies(ws)).toEqual([]);
  });

  it("does not count a run killed by a signal as a caught fault", async () => {
    const ws = workspace();
    repository(ws);
    let runs = 0;
    const killed: ToolProcessRunner = (executable, args, options) =>
      executable === "node"
        ? Promise.resolve({ exitCode: (runs += 1) === 1 ? 0 : 124, output: "", timedOut: false, durationMs: 1 })
        : runToolProcess(executable, args, options);
    const { output } = await prove(ws, ["--revert", "src/max.js", ...command], killed);
    expect(results(output)[0]).toMatchObject({ caught: null, reason: "killed" });
    expect(output.ok).toBe(false);
  });

  it("refuses a call that could not prove anything", async () => {
    const ws = workspace();
    await expect(prove(ws, ["--revert", "a", "--", "node", "x"])).rejects.toThrow(/initialized project/u);
    repository(ws);
    await expect(prove(ws, ["--revert", "src/max.js"])).rejects.toThrow(/test command after --/u);
    await expect(prove(ws, command)).rejects.toThrow(/--revert <file> or --swap/u);
    await expect(prove(ws, ["--revert", ".gitignore", ...command])).rejects.toThrow(/same as in HEAD/u);
    await expect(prove(ws, ["--swap", "none.json", ...command])).rejects.toThrow(/not found/u);
    await expect(prove(ws, ["--revert", "src/max.js", "--", "node", join(ws.cwd, "max.test.js")])).rejects.toThrow(
      /absolute path/u,
    );
    const plain = workspace();
    plain.write(".harnix/config.yaml", "schemaVersion: 1\nlanguages: []\ntechnologies: []\n");
    const noGit: ToolProcessRunner = () =>
      Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 });
    await expect(prove(plain, ["--revert", "a", ...command], noGit)).rejects.toThrow(/Git repository/u);
  });
});
