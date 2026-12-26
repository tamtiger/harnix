import { describe, expect, it } from "vitest";

import { parseLsof, parseNetstat, parseSs } from "src/core/tools/port-who.js";
import type { ToolProcessRunner } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const NETSTAT = [
  "Active Connections",
  "  Proto  Local Address          Foreign Address        State           PID",
  "  TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       4242",
  "  TCP    127.0.0.1:30001        0.0.0.0:0              LISTENING       999",
  "  TCP    [::]:3000              [::]:0                 LISTENING       4242",
  "  TCP    10.0.0.5:3000          10.0.0.9:50000         ESTABLISHED     777",
].join("\r\n");
const SS =
  'LISTEN 0 511 0.0.0.0:3000 0.0.0.0:* users:(("node",pid=4242,fd=19))\nLISTEN 0 4096 127.0.0.1:30001 0.0.0.0:*\n';

const reply =
  (map: Record<string, { exitCode: number; output: string }>): ToolProcessRunner =>
  (exe, args) => {
    const hit = map[exe] ?? { exitCode: 127, output: "not found" };
    void args;
    return Promise.resolve({ ...hit, timedOut: false, durationMs: 1 });
  };

describe("harnix tool port-who", () => {
  it("parses netstat, ss and lsof output for the exact port only", () => {
    expect(parseNetstat(NETSTAT, 3000)).toEqual([4242]);
    expect(parseSs(SS, 3000)).toEqual([{ name: "node", pid: 4242 }]);
    expect(parseLsof("p4242\ncnode\np9\ncother\n")).toEqual([
      { pid: 4242, name: "node" },
      { pid: 9, name: "other" },
    ]);
  });

  it("names the Windows holder from netstat and tasklist without ending anything", async () => {
    const ws = workspace();
    const calls: string[] = [];
    const runProcess: ToolProcessRunner = (exe, args) => {
      calls.push(exe);
      const output = exe === "netstat.exe" ? NETSTAT : '"node.exe","4242","Console","1","50,000 K"';
      return Promise.resolve({ exitCode: 0, output, timedOut: false, durationMs: 1 });
      void args;
    };
    const { output } = await ws.run(["port-who", "3000"], { runProcess, platform: "win32" });
    expect(output).toMatchObject({
      ok: true,
      port: 3000,
      listening: true,
      processes: [{ pid: 4242, name: "node.exe", command: null }],
    });
    expect(calls.every((exe) => ["netstat.exe", "tasklist.exe"].includes(exe))).toBe(true);
  });

  it("asks netstat for both address families, so a holder on ::1 only is named", async () => {
    const ws = workspace();
    const seen: string[][] = [];
    const runProcess: ToolProcessRunner = (exe, args) => {
      if (exe === "netstat.exe") seen.push([...args]);
      const output =
        exe === "netstat.exe"
          ? "  TCP    [::1]:5173   [::]:0   LISTENING   77\r\n  UDP    [::1]:5173   *:*   78"
          : '"node.exe","77","Console","1","5 K"';
      return Promise.resolve({ exitCode: 0, output, timedOut: false, durationMs: 1 });
    };
    const { output } = await ws.run(["port-who", "5173"], { runProcess, platform: "win32" });
    expect(output).toMatchObject({ listening: true, processes: [{ pid: 77, name: "node.exe" }] });
    // `-p TCP` lists IPv4 only on Windows.
    expect(seen).toEqual([["-ano"]]);
  });

  it("reads Linux holders from ss with their command line", async () => {
    const ws = workspace();
    const runProcess = reply({ ss: { exitCode: 0, output: SS }, ps: { exitCode: 0, output: "node server.js\n" } });
    const { output } = await ws.run(["port-who", "3000"], { runProcess, platform: "linux" });
    expect(output).toMatchObject({
      listening: true,
      processes: [{ pid: 4242, name: "node", command: "node server.js" }],
    });
  });

  it("falls back to lsof, answers a free port as empty and reports an unsupported machine", async () => {
    const ws = workspace();
    const free = reply({ ss: { exitCode: 127, output: "" }, lsof: { exitCode: 1, output: "" } });
    expect((await ws.run(["port-who", "3000"], { runProcess: free, platform: "linux" })).output).toMatchObject({
      ok: true,
      listening: false,
      processes: [],
    });
    const none = reply({});
    expect((await ws.run(["port-who", "3000"], { runProcess: none, platform: "darwin" })).output).toMatchObject({
      ok: false,
      supported: false,
    });
    await expect(ws.run(["port-who", "abc"])).rejects.toThrow(/port must be an integer/u);
    await expect(ws.run(["port-who"])).rejects.toThrow(/needs <port>/u);
  });
});
