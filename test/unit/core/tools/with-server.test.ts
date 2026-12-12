import { describe, expect, it } from "vitest";

import type { RunningToolProcess } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();

function fakeServer(options: { exitAfterMs?: number } = {}): { server: RunningToolProcess; stopped: () => number } {
  let stops = 0;
  let resolveExit: (code: number) => void = () => undefined;
  const exited = new Promise<number>((resolve) => {
    resolveExit = resolve;
    if (options.exitAfterMs !== undefined) setTimeout(() => resolve(3), options.exitAfterMs);
  });
  return {
    server: {
      pid: 1,
      exited,
      output: () => "boot log",
      stop: () => {
        stops += 1;
        resolveExit(0);
        return Promise.resolve();
      },
    },
    stopped: () => stops,
  };
}

const ok =
  (output = "done") =>
  () =>
    Promise.resolve({ exitCode: 0, output, timedOut: false, durationMs: 5 });

describe("harnix tool with-server", () => {
  it("waits for the port, runs the command, returns its exit code and stops the server", async () => {
    const ws = workspace();
    const { server, stopped } = fakeServer();
    let probes = 0;
    const started: string[][] = [];
    const { output, exitCode } = await ws.run(
      ["with-server", "--server", 'npm run "dev server"', "--port", "4000", "--", "node", "t.js"],
      {
        startProcess: (exe, args) => {
          started.push([exe, ...args]);
          return server;
        },
        probePort: () => Promise.resolve(++probes >= 3),
        runProcess: () => Promise.resolve({ exitCode: 5, output: "boom", timedOut: false, durationMs: 9 }),
      },
    );
    expect(started).toEqual([["npm", "run", "dev server"]]);
    expect(probes).toBe(3);
    expect(exitCode).toBe(5);
    expect(output).toMatchObject({ ok: false, exitCode: 5 });
    expect(stopped()).toBe(1);
  });

  it("passes with exit 0 and still stops the server", async () => {
    const ws = workspace();
    const { server, stopped } = fakeServer();
    const { exitCode } = await ws.run(["with-server", "--server", "x", "--port", "1", "--", "y"], {
      startProcess: () => server,
      probePort: () => Promise.resolve(true),
      runProcess: ok(),
    });
    expect(exitCode).toBe(0);
    expect(stopped()).toBe(1);
  });

  it("answers a wait that runs out with a clear reason, never runs the command, and stops the server", async () => {
    const ws = workspace();
    const { server, stopped } = fakeServer();
    let ran = false;
    const { output, exitCode } = await ws.run(
      ["with-server", "--server", "x", "--port", "1", "--timeout", "1", "--", "y"],
      {
        startProcess: () => server,
        probePort: () => Promise.resolve(false),
        runProcess: () => {
          ran = true;
          return ok()();
        },
      },
    );
    expect(output).toMatchObject({ ok: false, reason: "server-timeout" });
    expect(exitCode).toBe(1);
    expect(ran).toBe(false);
    expect(stopped()).toBe(1);
  });

  it("reports a server that exits before its port opens, with its masked tail", async () => {
    const ws = workspace();
    const { server, stopped } = fakeServer({ exitAfterMs: 20 });
    const { output } = await ws.run(["with-server", "--server", "x", "--port", "1", "--timeout", "5", "--", "y"], {
      startProcess: () => server,
      probePort: () => Promise.resolve(false),
      runProcess: ok(),
    });
    expect(output).toMatchObject({ ok: false, reason: "server-exited", serverExitCode: 3, serverTail: ["boot log"] });
    expect(stopped()).toBe(1);
  });

  it("stops the server even when the command throws, and validates its arguments", async () => {
    const ws = workspace();
    const { server, stopped } = fakeServer();
    await expect(
      ws.run(["with-server", "--server", "x", "--port", "1", "--", "y"], {
        startProcess: () => server,
        probePort: () => Promise.resolve(true),
        runProcess: () => Promise.reject(new Error("spawn failed")),
      }),
    ).rejects.toThrow(/spawn failed/u);
    expect(stopped()).toBe(1);
    await expect(ws.run(["with-server", "--server", "x", "--port", "70000", "--", "y"])).rejects.toThrow(
      /--port must be an integer/u,
    );
    await expect(ws.run(["with-server", "--server", "x", "--port", "1"])).rejects.toThrow(/needs a command after --/u);
  });
});
