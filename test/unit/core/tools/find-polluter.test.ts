import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TOOLS } from "src/core/tools/registry.js";
import type { ToolProcessRunner } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();

/** Test files must exist, so every case starts from the same few. */
function seed(ws: ReturnType<typeof workspace>): void {
  for (const name of ["a.js", "b.js", "c.js", "a.test.js", "b.test.js", "c.test.js"]) ws.write(name, "");
}

const pass = { exitCode: 0, output: "ok", timedOut: false, durationMs: 3 };

/** A runner that records every call and lets a test file create the polluted path while it "runs". */
function recorder(effect: (file: string) => void = () => undefined, result = pass) {
  const calls: string[][] = [];
  const runProcess: ToolProcessRunner = (executable, args) => {
    calls.push([executable, ...args]);
    effect(args.at(-1) ?? "");
    return Promise.resolve(result);
  };
  return { calls, runProcess };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("harnix tool find-polluter", () => {
  it("is a packaged builtin tool whose arguments describe the check path, timeout, files and command", () => {
    const tool = TOOLS.find((entry) => entry.name === "find-polluter");
    expect(tool).toMatchObject({ kind: "builtin", requires: [], exitFromOutput: true });
    expect(tool?.args.map((arg) => arg.name)).toEqual(["--check", "--timeout", "<file...>", "-- <exe> [args...]"]);
    expect(tool?.args.find((arg) => arg.name === "--check")?.required).toBe(true);
  });

  it("stops at the first file after which the path appears and never runs the files behind it", async () => {
    const ws = workspace();
    seed(ws);
    const { calls, runProcess } = recorder((file) => {
      if (file === "b.test.js") ws.write("polluted.txt", "x");
    });
    const { output, exitCode } = await ws.run(
      ["find-polluter", "--check", "polluted.txt", "a.test.js", "b.test.js", "c.test.js", "--", "node", "--test"],
      { runProcess },
    );
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({ ok: false, exitCode: 1, polluter: "b.test.js", checked: 2, total: 3 });
    expect(calls).toEqual([
      ["node", "--test", "a.test.js"],
      ["node", "--test", "b.test.js"],
    ]);
    expect(output.rerun).toBe("node --test b.test.js");
  });

  it("reports no polluter when the path never appears, after running every file", async () => {
    const ws = workspace();
    seed(ws);
    const { calls, runProcess } = recorder();
    const { output, exitCode } = await ws.run(
      ["find-polluter", "--check", "polluted.txt", "a.js", "b.js", "c.js", "--", "node"],
      { runProcess },
    );
    expect(exitCode).toBe(0);
    expect(output).toMatchObject({ ok: true, exitCode: 0, polluter: null, checked: 3, total: 3 });
    expect(calls).toHaveLength(3);
  });

  it("refuses to start when the path already exists, runs nothing and leaves the path untouched", async () => {
    const ws = workspace();
    seed(ws);
    ws.write("polluted.txt", "keep me");
    const { calls, runProcess } = recorder();
    const { output, exitCode } = await ws.run(["find-polluter", "--check", "polluted.txt", "a.js", "--", "node"], {
      runProcess,
    });
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({ ok: false, reason: "already-exists", polluter: null, checked: 0, total: 1 });
    expect(calls).toEqual([]);
    expect(existsSync(join(ws.cwd, "polluted.txt"))).toBe(true);
  });

  it("does not remove the polluted path after it finds the polluter", async () => {
    const ws = workspace();
    seed(ws);
    const { runProcess } = recorder(() => ws.write("polluted.txt", "x"));
    await ws.run(["find-polluter", "--check", "polluted.txt", "a.js", "--", "node"], { runProcess });
    expect(existsSync(join(ws.cwd, "polluted.txt"))).toBe(true);
  });

  it("sees a directory or a path made by the test as pollution too", async () => {
    const ws = workspace();
    seed(ws);
    const { runProcess } = recorder((file) => {
      if (file === "b.js") mkdirSync(join(ws.cwd, "leftover", "nested"), { recursive: true });
    });
    const { output } = await ws.run(["find-polluter", "--check", "leftover", "a.js", "b.js", "--", "node"], {
      runProcess,
    });
    expect(output).toMatchObject({ polluter: "b.js", checked: 2 });
  });
});

describe("harnix tool find-polluter limits and refusals", () => {
  it("rejects a check path or a test file outside the working directory before any process starts", async () => {
    const ws = workspace();
    seed(ws);
    const { calls, runProcess } = recorder();
    await expect(
      ws.run(["find-polluter", "--check", "../escape.txt", "a.js", "--", "node"], { runProcess }),
    ).rejects.toThrow(/outside the working directory/u);
    await expect(
      ws.run(["find-polluter", "--check", "polluted.txt", "../evil.test.js", "--", "node"], { runProcess }),
    ).rejects.toThrow(/outside the working directory/u);
    await expect(
      ws.run(["find-polluter", "--check", join(tmpdir(), "abs.txt"), "a.js", "--", "node"], { runProcess }),
    ).rejects.toThrow(/outside the working directory/u);
    expect(calls).toEqual([]);
  });

  it("rejects a path that leaves the working directory through a symlink or junction", async () => {
    const ws = workspace();
    seed(ws);
    const outside = mkdtempSync(join(tmpdir(), "harnix-polluter-out-"));
    try {
      symlinkSync(outside, join(ws.cwd, "link"), "junction");
      const { calls, runProcess } = recorder();
      await expect(
        ws.run(["find-polluter", "--check", "link/made.txt", "a.js", "--", "node"], { runProcess }),
      ).rejects.toThrow(/outside the working directory/u);
      expect(calls).toEqual([]);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it("needs a command after -- and at least one test file", async () => {
    const ws = workspace();
    seed(ws);
    await expect(ws.run(["find-polluter", "--check", "p.txt", "a.js"])).rejects.toThrow(/needs a command after --/u);
    await expect(ws.run(["find-polluter", "--check", "p.txt", "--", "node"])).rejects.toThrow(/needs <file\.\.\.>/u);
  });

  it("rejects more than 200 test files and a timeout outside 1 to 1800 seconds", async () => {
    const ws = workspace();
    seed(ws);
    const files = Array.from({ length: 201 }, (_, index) => `t${index}.js`);
    await expect(ws.run(["find-polluter", "--check", "p.txt", ...files, "--", "node"])).rejects.toThrow(/200/u);
    await expect(
      ws.run(["find-polluter", "--check", "p.txt", "--timeout", "1801", "a.js", "--", "node"]),
    ).rejects.toThrow(/--timeout must be an integer from 1 to 1800/u);
  });

  it("gives every run the timeout in milliseconds, 300 seconds by default", async () => {
    const ws = workspace();
    seed(ws);
    const timeouts: (number | undefined)[] = [];
    const runProcess: ToolProcessRunner = (_exe, _args, options) => {
      timeouts.push(options.timeoutMs);
      return Promise.resolve(pass);
    };
    await ws.run(["find-polluter", "--check", "p.txt", "a.js", "--", "node"], { runProcess });
    await ws.run(["find-polluter", "--check", "p.txt", "--timeout", "7", "a.js", "--", "node"], { runProcess });
    expect(timeouts).toEqual([300_000, 7000]);
  });

  it("stops with ok false when a run times out and does not call that file the polluter", async () => {
    const ws = workspace();
    seed(ws);
    const { calls, runProcess } = recorder(() => undefined, { ...pass, exitCode: 124, timedOut: true });
    const { output, exitCode } = await ws.run(["find-polluter", "--check", "p.txt", "a.js", "b.js", "--", "node"], {
      runProcess,
    });
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({ ok: false, timedOut: true, polluter: null, checked: 1, total: 2, file: "a.js" });
    expect(calls).toHaveLength(1);
  });

  it("stops before the next file once the time budget of the tool is spent", async () => {
    const ws = workspace();
    seed(ws);
    let now = 1_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const { calls, runProcess } = recorder(() => {
      now += 26 * 60 * 1000;
    });
    const { output } = await ws.run(["find-polluter", "--check", "p.txt", "a.js", "b.js", "--", "node"], {
      runProcess,
    });
    expect(output).toMatchObject({ ok: false, reason: "time-budget", polluter: null, checked: 1, total: 2 });
    expect(calls).toHaveLength(1);
  });

  it("masks secrets and machine paths in the output tail it returns", async () => {
    const ws = workspace();
    seed(ws);
    const { runProcess } = recorder(
      (file) => {
        if (file === "a.js") ws.write("p.txt", "x");
      },
      // harnix-ignore-secret: a fake credential that the redaction must hide
      { ...pass, output: `password=hunter2supersecret\nfailed in ${ws.cwd}` },
    );
    const { output } = await ws.run(["find-polluter", "--check", "p.txt", "a.js", "--", "node"], { runProcess });
    const text = JSON.stringify(output);
    expect(text).not.toContain("hunter2supersecret");
    expect(text).not.toContain(ws.cwd);
  });

  it("refuses a test file that does not exist, so a typo is never reported as no polluter", async () => {
    const ws = workspace();
    seed(ws);
    const { calls, runProcess } = recorder();
    await expect(
      ws.run(["find-polluter", "--check", "p.txt", "a.js", "typo.js", "--", "node"], { runProcess }),
    ).rejects.toThrow(/Test file not found: typo\.js/u);
    expect(calls).toEqual([]);
  });

  it("refuses a file that starts with a dash and a check path that is the working directory itself", async () => {
    const ws = workspace();
    seed(ws);
    const { runProcess } = recorder();
    await expect(ws.run(["find-polluter", "--check", "p.txt", "-x", "--", "node"], { runProcess })).rejects.toThrow(
      /may not start with "-"/u,
    );
    await expect(ws.run(["find-polluter", "--check", ".", "a.js", "--", "node"], { runProcess })).rejects.toThrow(
      /not the directory itself/u,
    );
  });

  it("counts the runs that exited non-zero when no polluter is found", async () => {
    const ws = workspace();
    seed(ws);
    const { runProcess } = recorder(() => undefined, { ...pass, exitCode: 1 });
    const { output } = await ws.run(["find-polluter", "--check", "p.txt", "a.js", "b.js", "--", "node"], {
      runProcess,
    });
    expect(output).toMatchObject({ ok: true, polluter: null, checked: 2, failedRuns: 2 });
  });

  it("never lets one run outlast the time budget that is left", async () => {
    const ws = workspace();
    seed(ws);
    let now = 1_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const timeouts: (number | undefined)[] = [];
    const runProcess: ToolProcessRunner = (_exe, _args, options) => {
      timeouts.push(options.timeoutMs);
      now += 20 * 60 * 1000;
      return Promise.resolve(pass);
    };
    await ws.run(["find-polluter", "--check", "p.txt", "--timeout", "1800", "a.js", "b.js", "--", "node"], {
      runProcess,
    });
    expect(timeouts).toEqual([1_500_000, 300_000]);
  });
});
