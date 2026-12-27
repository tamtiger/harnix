import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { PRECOMMIT_TOOL } from "src/core/tools/precommit.js";
import { runTool } from "src/core/tools/run.js";
import { MAX_TOOL_OUTPUT, runToolProcess, type ToolProcessRunner } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
// Assembled at run time so this file never holds a literal credential.
const AWS_KEY = `AKIA${"ABCDEFGHIJKLMNOP"}`;
const GENERIC = `const password = "${"hunter2hunter2"}";`;

describe("harnix tool precommit", () => {
  it("passes every step on clean files", async () => {
    const ws = workspace();
    ws.write("a.ts", "export const a = 1;\n");
    const { output, exitCode } = await ws.run(["precommit", "a.ts"]);
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({ ok: true, files: 1 });
    expect((output.steps as { ok: boolean }[]).every((step) => step.ok)).toBe(true);
  });

  it("reports a conflict marker with file:line, and a Markdown rule alone is not one", async () => {
    const ws = workspace();
    ws.write("c.txt", "a\n<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> branch\n");
    ws.write("r.md", "Title\n=======\n");
    const { output, exitCode } = await ws.run(["precommit", "c.txt", "r.md"]);
    const step = (output.steps as { name: string; findings: { file: string; line: number }[] }[]).find(
      (entry) => entry.name === "conflict-markers",
    );
    expect(exitCode).toBe(1);
    expect(step?.findings).toEqual([
      { file: "c.txt", line: 2, rule: "conflict-marker" },
      { file: "c.txt", line: 6, rule: "conflict-marker" },
    ]);
  });

  it("names the rule of a secret and never prints its value", async () => {
    const ws = workspace();
    ws.write("k.ts", `const key = "${AWS_KEY}";\n${GENERIC}\nconst ok = "<your-key-here>";\n`);
    const { output, exitCode } = await ws.run(["precommit", "k.ts"]);
    const text = JSON.stringify(output);
    expect(exitCode).toBe(1);
    expect(text).toContain("aws-access-key");
    expect(text).toContain("credential-assignment");
    expect(text).not.toContain(AWS_KEY);
    expect(text).not.toContain("hunter2hunter2");
  });

  it("flags lockfile sources outside the npm registry and non-registry dependency specs", async () => {
    const ws = workspace();
    ws.write("pnpm-lock.yaml", "packages:\n  a@1.0.0:\n    resolution: {tarball: http://x.test/a.tgz}\n");
    ws.write("package.json", JSON.stringify({ dependencies: { good: "^1.0.0", bad: "github:user/repo" } }, null, 2));
    const { output } = await ws.run(["precommit", "pnpm-lock.yaml", "package.json"]);
    const rules = (output.steps as { name: string; findings: { rule: string }[] }[])
      .find((entry) => entry.name === "lockfile-sources")
      ?.findings.map((finding) => finding.rule);
    expect(rules).toEqual(
      expect.arrayContaining([
        "lockfile-tarball",
        "lockfile-http-url",
        "lockfile-no-integrity",
        "manifest-non-registry-dependency",
      ]),
    );
  });

  it("finds an unquoted credential and a git source in package-lock.json, and accepts a placeholder", async () => {
    const ws = workspace();
    const value = ["hunter2", "secretvalue"].join("");
    ws.write(".env", `DB_PASSWORD=${value}\nAPI_KEY=change-me-1234\n`);
    ws.write("package-lock.json", '{\n"resolved": "git+https://x.test/y.git"\n}\n');
    const { output, exitCode } = await ws.run(["precommit", ".env", "package-lock.json"]);
    expect(exitCode).toBe(1);
    expect(output.steps).toMatchObject([
      { name: "conflict-markers", ok: true },
      { name: "secrets", findings: [{ file: ".env", line: 1, rule: "unquoted-credential" }] },
      { name: "lockfile-sources", findings: [{ file: "package-lock.json", line: 2, rule: "lockfile-git-source" }] },
    ]);
    expect(JSON.stringify(output)).not.toContain(value);
  });

  it("skips binary files and refuses a path outside the working directory", async () => {
    const ws = workspace();
    ws.write("b.bin", `\u0000${AWS_KEY}`);
    expect((await ws.run(["precommit", "b.bin"])).output).toMatchObject({
      ok: true,
      files: 0,
      skipped: [{ file: "b.bin", reason: "binary" }],
    });
    await expect(ws.run(["precommit", "../x"])).rejects.toThrow(/outside the working directory/u);
  });

  it("reads the staged files through the process runner when no path is given", async () => {
    const ws = workspace();
    ws.write("s.ts", "<<<<<<< HEAD\n");
    const calls: string[][] = [];
    const runProcess = (exe: string, args: readonly string[]) => {
      calls.push([exe, ...args]);
      return Promise.resolve({
        exitCode: 0,
        output: args[0] === "diff" ? "s.ts\0" : "\n",
        timedOut: false,
        durationMs: 1,
      });
    };
    const { exitCode } = await ws.run(["precommit"], { runProcess });
    expect(calls).toEqual([
      ["git", "rev-parse", "--show-cdup"],
      ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    ]);
    expect(exitCode).toBe(1);
    const failing = () => Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 });
    await expect(ws.run(["precommit"], { runProcess: failing })).rejects.toThrow(/staged files could not be read/u);
  });

  it("finds a staged secret from the root, from a subdirectory and under any file name", async () => {
    const ws = workspace();
    const names = ["khóa.js", "two words.js", "it's.js", "sub/deep.js"];
    for (const name of names) ws.write(name, `const key = "${AWS_KEY}";\n`);
    execFileSync("git", ["init", "-q"], { cwd: ws.cwd });
    execFileSync("git", ["add", "."], { cwd: ws.cwd });

    for (const cwd of [ws.cwd, join(ws.cwd, "sub")]) {
      const runProcess: ToolProcessRunner = (exe, args, options) => runToolProcess(exe, args, { ...options, cwd });
      const { output, exitCode } = await runTool({
        registry: [PRECOMMIT_TOOL],
        argv: ["precommit"],
        context: { cwd, runProcess } as unknown as Parameters<typeof runTool>[0]["context"],
      });
      expect(exitCode).toBe(1);
      expect(output.files).toBe(names.length);
      const secrets = (output.steps as { name: string; findings: { file: string }[] }[]).find(
        (step) => step.name === "secrets",
      );
      expect(secrets?.findings.map((finding) => finding.file).sort()).toEqual([...names].sort());
    }
  });

  it("exits as a usage error for a given path that is missing or a directory", async () => {
    const ws = workspace();
    ws.write("dir/a.ts", "ok\n");
    await expect(ws.run(["precommit", "gone.ts"])).rejects.toThrow(/File not found: gone\.ts/u);
    await expect(ws.run(["precommit", "dir"])).rejects.toThrow(/Not a file: dir/u);
  });

  it("is not ok for UTF-16 text, which it cannot read, unlike a real binary", async () => {
    const ws = workspace();
    const token = `ghp_${"a1B2".repeat(9)}`;
    ws.write("utf16.txt", Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(token, "utf16le")]));
    expect((await ws.run(["precommit", "utf16.txt"])).output).toMatchObject({
      ok: false,
      skipped: [{ file: "utf16.txt", reason: "utf-16" }],
    });
  });

  it("is not ok when a file is too large, gone from the working tree or over the file limit", async () => {
    const ws = workspace();
    ws.write("big.log", "x".repeat(8 * 1024 * 1024 + 1));
    ws.write("a.ts", "ok\n");
    expect(await ws.run(["precommit", "a.ts", "big.log"])).toMatchObject({
      exitCode: 1,
      output: { ok: false, files: 1, skipped: [{ file: "big.log", reason: "too-large" }], skippedCount: 1 },
    });

    const staged = (paths: string[]) => (_exe: string, args: readonly string[]) =>
      Promise.resolve({
        exitCode: 0,
        output: args[0] === "diff" ? paths.map((path) => `${path}\0`).join("") : "",
        timedOut: false,
        durationMs: 1,
      });
    expect((await ws.run(["precommit"], { runProcess: staged(["gone.ts"]) })).output).toMatchObject({
      ok: false,
      skipped: [{ file: "gone.ts", reason: "missing" }],
    });
    const many = await ws.run(["precommit"], { runProcess: staged(Array.from({ length: 501 }, () => "a.ts")) });
    expect(many.output).toMatchObject({ ok: false, files: 500, skipped: [{ reason: "over-file-limit" }] });
  });

  it("reads what it can of a staged list too long to hold, and never calls it clean", async () => {
    const ws = workspace();
    ws.write("hóa-đơn.ts", `const key = "${AWS_KEY}";\n`);
    ws.write("cut.ts", "ok\n");
    // The process runner keeps the tail, so the first name of a full buffer may be half a name.
    const flood =
      (paths: readonly string[], exitCode = 0) =>
      (_exe: string, args: readonly string[]) =>
        Promise.resolve({
          exitCode,
          output:
            args[0] === "diff"
              ? paths
                  .map((path) => `${path}\0`)
                  .join("")
                  .slice(-MAX_TOOL_OUTPUT)
              : "",
          timedOut: false,
          durationMs: 1,
        });
    const unlisted = { file: "(staged files not listed)", reason: "not-listed" };

    const few = await ws.run(["precommit"], { runProcess: flood(["x".repeat(MAX_TOOL_OUTPUT), "hóa-đơn.ts"]) });
    expect(few).toMatchObject({ exitCode: 1, output: { ok: false, files: 1, skipped: [unlisted], skippedCount: 1 } });
    expect(JSON.stringify(few.output)).toContain("aws-access-key");

    const clean = await ws.run(["precommit"], { runProcess: flood(["x".repeat(MAX_TOOL_OUTPUT), "cut.ts"]) });
    expect(clean).toMatchObject({ exitCode: 1, output: { ok: false, files: 1, skipped: [unlisted] } });

    const many = await ws.run(["precommit"], { runProcess: flood(Array.from({ length: 20_000 }, () => "cut.ts")) });
    expect(many.output).toMatchObject({ ok: false, files: 500 });
    expect((many.output.skipped as unknown[]).slice(0, 2)).toMatchObject([unlisted, { reason: "over-file-limit" }]);

    const oneName = await ws.run(["precommit"], { runProcess: flood(["x".repeat(MAX_TOOL_OUTPUT * 2)]) });
    expect(oneName.output).toMatchObject({ ok: false, files: 0, skipped: [unlisted] });
    await expect(ws.run(["precommit"], { runProcess: flood(["x".repeat(MAX_TOOL_OUTPUT)], 128) })).rejects.toThrow(
      /staged files could not be read/u,
    );
  });
});

describe("precommit and the waivers the finish advisory recommends", () => {
  // Built at run time, so this file holds no secret-shaped text.
  const line = (value: string, comment = ""): string => `const ${"pass"}word = "${value}";${comment}\n`;

  it("skips a waived line or file, counts what it skipped and still reports the rest", async () => {
    const ws = workspace();
    ws.write("line.ts", line("Tr0ub4dor-one", " // harnix-ignore-secret") + line("Tr0ub4dor-two"));
    ws.write("file.ts", `// harnix-secret-waiver: fake values of a parser test\n${line("Tr0ub4dor-three")}`);
    const { output, exitCode } = await ws.run(["precommit", "line.ts", "file.ts"]);
    const secrets = (output.steps as Record<string, unknown>[]).find((step) => step.name === "secrets");
    expect(exitCode).toBe(1);
    expect(secrets).toMatchObject({ ok: false, count: 1, waived: 2, findings: [{ file: "line.ts", line: 2 }] });
  });

  it("passes when every hit is waived, and a waiver never hides a conflict marker", async () => {
    const ws = workspace();
    const waived = `// harnix-secret-waiver: test data\n${line("Tr0ub4dor-four")}`;
    ws.write("ok.ts", waived);
    ws.write("conflict.ts", `${waived}<<<<<<< HEAD\n`);
    expect((await ws.run(["precommit", "ok.ts"])).exitCode).toBe(0);
    expect((await ws.run(["precommit", "conflict.ts"])).exitCode).toBe(1);
  });
});
