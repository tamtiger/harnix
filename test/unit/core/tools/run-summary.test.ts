import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { TOOL_LOG_PATH } from "src/core/tools/run-summary.js";
import { runToolProcess } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const real = (exe: string, args: readonly string[], options: Parameters<typeof runToolProcess>[2]) =>
  runToolProcess(exe, args, options);
const node = (code: string): string[] => ["run-summary", "--", process.execPath, "-e", code];

describe("harnix tool run-summary", () => {
  it("reports exit code 0 for a passing command and keeps the tail", async () => {
    const ws = workspace();
    const { output, exitCode } = await ws.run(node("console.log('one'); console.log('two')"), { runProcess: real });
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({ ok: true, exitCode: 0, timedOut: false, problemCount: 0 });
    expect(output.tail).toContain("two");
  });

  it("returns the exit code of the command and its problem lines, capped by --max-lines", async () => {
    const ws = workspace();
    const code = "for (let i = 0; i < 5; i++) console.error('Error number ' + i); console.log('fine'); process.exit(7)";
    const { output, exitCode } = await ws.run(["run-summary", "--max-lines", "2", "--", process.execPath, "-e", code], {
      runProcess: real,
    });
    expect(exitCode).toBe(7);
    expect(output).toMatchObject({ ok: false, exitCode: 7, problemCount: 5 });
    expect(output.problemLines).toHaveLength(2);
  });

  it("finds a problem line far above the tail, and says so when even the kept output was cut", async () => {
    const ws = workspace();
    const code = (lines: number) =>
      node(
        `console.error('FAILED a.test.ts'); process.stdout.write('noise line\\n'.repeat(${lines})); process.exitCode = 1`,
      );
    const long = (await ws.run(code(100_000), { runProcess: real })).output;
    expect(long).toMatchObject({ problemLines: ["FAILED a.test.ts"], problemCount: 1 });
    expect(long).not.toHaveProperty("outputCut");
    expect((await ws.run(code(500_000), { runProcess: real })).output).toMatchObject({ ok: false, outputCut: true });
  });

  it("does not count the zero totals of a clean run as problems", async () => {
    const ws = workspace();
    const lines = [
      "ℹ fail 0",
      "Tests: 0 failed, 12 passed",
      "0 errors, 0 warnings",
      "Failures: 0",
      "failed 10",
      "1 error",
      "score 1.0 errors",
    ];
    const { output } = await ws.run(node(`console.log(${JSON.stringify(lines.join("\n"))})`), { runProcess: real });
    expect(output.problemLines).toEqual(["failed 10", "1 error", "score 1.0 errors"]);
  });

  it("keeps only the tail of a very long output and masks a secret in it", async () => {
    const ws = workspace();
    const token = `ghp_${"b".repeat(36)}`;
    const code = `for (let i = 0; i < 3000; i++) console.log('line ' + i); console.log('${token}')`;
    const { output } = await ws.run(["run-summary", "--tail", "3", "--", process.execPath, "-e", code], {
      runProcess: real,
    });
    expect(output.tail).toHaveLength(3);
    expect(JSON.stringify(output)).not.toContain(token);
  });

  it("writes the redacted log only when the project is initialised", async () => {
    const ws = workspace();
    await ws.run(node("console.log('x')"), { runProcess: real });
    expect(existsSync(join(ws.cwd, TOOL_LOG_PATH))).toBe(false);
    ws.write(".harnix/config.yaml", "x: 1\n");
    const token = `ghp_${"c".repeat(36)}`;
    const { output } = await ws.run(node(`console.log('${token}')`), { runProcess: real });
    expect(output.logPath).toBe(TOOL_LOG_PATH);
    const log = readFileSync(join(ws.cwd, TOOL_LOG_PATH), "utf8");
    expect(log).toContain("<redacted>");
    expect(log).not.toContain(token);
  });

  it("runs the command --repeat times and reports runs, failures and every exit code", async () => {
    const ws = workspace();
    ws.write("count.txt", "");
    // Fails on the second of three runs: the counter file grows by one byte per run.
    const code =
      "const f=require('fs');f.appendFileSync('count.txt','x');process.exit(f.statSync('count.txt').size===2?1:0)";
    const { output, exitCode } = await ws.run(["run-summary", "--repeat", "3", "--", process.execPath, "-e", code], {
      runProcess: real,
    });
    expect(output).toMatchObject({ ok: false, runs: 3, failures: 1, exitCodes: [0, 1, 0] });
    expect(exitCode).toBe(1);
  });

  it("with --repeat shows the output of the first failing run, not of a later passing one", async () => {
    const ws = workspace();
    ws.write("count.txt", "");
    const code =
      "const f=require('fs');f.appendFileSync('count.txt','x');const n=f.statSync('count.txt').size;" +
      "console.log(n===2?'error: boom on run 2':'fine run '+n);process.exit(n===2?1:0)";
    const { output } = await ws.run(["run-summary", "--repeat", "3", "--", process.execPath, "-e", code], {
      runProcess: real,
    });
    expect(output).toMatchObject({ ok: false, exitCode: 1, problemCount: 1 });
    expect(JSON.stringify(output.tail)).toContain("boom on run 2");
    expect(JSON.stringify(output.tail)).not.toContain("fine run 3");
  });

  it("keeps the single-run output unchanged without --repeat and rejects a repeat outside 1 to 10", async () => {
    const ws = workspace();
    const { output } = await ws.run(node("console.log('x')"), { runProcess: real });
    expect(output).not.toHaveProperty("runs");
    await expect(ws.run(["run-summary", "--repeat", "0", "--", "x"])).rejects.toThrow(/--repeat must be an integer/u);
    await expect(ws.run(["run-summary", "--repeat", "11", "--", "x"])).rejects.toThrow(/--repeat must be an integer/u);
  });

  it("needs a command and rejects bad limits with a hint", async () => {
    const ws = workspace();
    await expect(ws.run(["run-summary"])).rejects.toThrow(/needs a command after --/u);
    await expect(ws.run(["run-summary", "--tail", "0", "--", "x"])).rejects.toThrow(/--tail must be an integer/u);
  });
});
