import { describe, expect, it } from "vitest";

import { runToolProcess, startToolProcess } from "src/utils/tool-process.js";

const node = process.execPath;

describe("runToolProcess", () => {
  it("runs an executable with an argument array and reports exit code, output and duration", async () => {
    const result = await runToolProcess(node, ["-e", "console.log('a b|c&d'); process.exit(3)"], {
      cwd: process.cwd(),
    });
    expect(result).toMatchObject({ exitCode: 3, timedOut: false });
    expect(result.output.trim()).toBe("a b|c&d");
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("merges an optional env over the current environment, and leaves it alone without one", async () => {
    const probe =
      "console.log(process.env.HARNIX_TEST_ENV ?? 'unset', process.env.PATH === undefined ? 'nopath' : 'path')";
    const withEnv = await runToolProcess(node, ["-e", probe], { cwd: process.cwd(), env: { HARNIX_TEST_ENV: "set" } });
    const without = await runToolProcess(node, ["-e", probe], { cwd: process.cwd() });
    expect(withEnv.output.trim()).toBe("set path");
    expect(without.output.trim()).toBe("unset path");
  });

  it("never passes arguments through a shell", async () => {
    const result = await runToolProcess(node, ["-e", "console.log(process.argv[1])", "$(echo injected);x"], {
      cwd: process.cwd(),
    });
    expect(result.output.trim()).toBe("$(echo injected);x");
  });

  it("gives a program that reads stdin an end of file at once", async () => {
    const reader = "process.stdin.resume(); process.stdin.on('end', () => console.log('eof'))";
    const result = await runToolProcess(node, ["-e", reader], { cwd: process.cwd(), timeoutMs: 5000 });
    expect(result).toMatchObject({ exitCode: 0, timedOut: false });
    expect(result.output.trim()).toBe("eof");
  });

  it("ends a process that exceeds the time limit", async () => {
    const result = await runToolProcess(node, ["-e", "setTimeout(()=>{}, 60000)"], {
      cwd: process.cwd(),
      timeoutMs: 300,
    });
    expect(result.timedOut).toBe(true);
    expect(result.exitCode).toBe(124);
  });

  it("keeps only the tail of a long output", async () => {
    const result = await runToolProcess(node, ["-e", "console.log('x'.repeat(5000) + 'END')"], {
      cwd: process.cwd(),
      outputLimit: 100,
    });
    expect(result.output.length).toBe(100);
    expect(result.output.trim().endsWith("END")).toBe(true);
  });

  it("refuses an empty or multi-line executable and reports a missing program as exit 127", async () => {
    await expect(runToolProcess("", [], { cwd: process.cwd() })).rejects.toThrow(/one executable/u);
    await expect(runToolProcess("a\nb", [], { cwd: process.cwd() })).rejects.toThrow(/one executable/u);
    expect((await runToolProcess("harnix-no-such-program-xyz", [], { cwd: process.cwd() })).exitCode).toBe(127);
  });
});

describe("startToolProcess", () => {
  it("keeps a process running, collects its output and stops it with the whole tree", async () => {
    const running = startToolProcess(node, ["-e", "console.log('up'); setInterval(() => {}, 1000)"], {
      cwd: process.cwd(),
    });
    for (let waited = 0; !running.output().includes("up") && waited < 50; waited += 1)
      await new Promise((r) => setTimeout(r, 100));
    expect(running.output()).toContain("up");
    expect(running.pid).toBeGreaterThan(0);
    await running.stop();
    expect(typeof (await running.exited)).toBe("number");
  });

  it("ends at once with 127 when the program does not exist and rejects a bad executable", async () => {
    const missing = startToolProcess("harnix-no-such-program-xyz", [], { cwd: process.cwd() });
    expect(await missing.exited).toBe(127);
    expect(() => startToolProcess("", [], { cwd: process.cwd() })).toThrow(/one executable/u);
  });

  it("keeps a whole listing without the error stream", async () => {
    const script = 'process.stderr.write("warning"); process.stdout.write("x".repeat(100000))';
    const result = await runToolProcess(process.execPath, ["-e", script], { cwd: process.cwd(), whole: true });
    expect(result.output).toBe("x".repeat(100_000));
  });
});
