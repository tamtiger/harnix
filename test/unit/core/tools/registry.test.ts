import { describe, expect, it } from "vitest";

import { catalogEntry, TOOLS } from "src/core/tools/registry.js";
import { runTool } from "src/core/tools/run.js";
import type { ToolContext, ToolDefinition } from "src/core/tools/types.js";

const echo: ToolDefinition = {
  name: "echo-args",
  kind: "builtin",
  summary: "Echoes its arguments.",
  requires: [],
  args: [
    { name: "--shout", type: "boolean", description: "Upper-case the text." },
    { name: "--times", type: "string", description: "Repeat count." },
    { name: "<text...>", type: "positional", required: true, description: "Text." },
    { name: "-- [args...]", type: "positional", description: "Passed through." },
  ],
  run: (context) =>
    Promise.resolve({
      ok: !context.parsed.options["--shout"],
      echoed: context.parsed.positionals,
      rest: context.parsed.rest,
    }),
};
const baseContext: Omit<ToolContext, "parsed"> = {
  cwd: ".",
  runProcess: () => Promise.reject(new Error("no process")),
  readStdin: () => Promise.resolve(""),
  toolsDir: ".",
  platform: process.platform,
  home: ".",
  env: {},
  startProcess: () => {
    throw new Error("no process");
  },
  probePort: () => Promise.resolve(false),
};
const run = (argv: string[]) => runTool({ registry: [echo], argv, context: baseContext });

describe("tool registry", () => {
  it("lists every tool with name, kind, summary, requires and args", async () => {
    const { output, exitCode } = await run([]);
    expect(exitCode).toBe(0);
    expect(output).toEqual({ ok: true, tools: [catalogEntry(echo)] });
    expect(Object.keys((output.tools as unknown[])[0] as object).sort()).toEqual([
      "args",
      "kind",
      "name",
      "requires",
      "summary",
    ]);
  });

  it("names the nearest tool for an unknown name", async () => {
    await expect(run(["echo-arg"])).rejects.toThrow(/Unknown tool echo-arg\.\nGợi ý: Did you mean echo-args\?/u);
    await expect(run(["zzzzzz"])).rejects.toThrow(/Gợi ý: harnix tool lists/u);
  });

  it("leads a name that describes the job to the packaged tool that does it", async () => {
    const ws = { run: (argv: string[]) => runTool({ registry: TOOLS, argv, context: baseContext }) };
    await expect(ws.run(["screenshot"])).rejects.toThrow(/Did you mean browser\? harnix tool browser --help/u);
    await expect(ws.run(["excel"])).rejects.toThrow(/Did you mean office-text\?/u);
    await expect(ws.run(["quantum"])).rejects.toThrow(/Gợi ý: harnix tool lists the available tools/u);
  });

  it("prints the arguments of one tool for --help without running it", async () => {
    const { output } = await run(["echo-args", "--help"]);
    expect(output).toMatchObject({ ok: true, name: "echo-args", args: echo.args });
  });

  it("parses options, positionals and the part after --, and maps ok:false to exit code 1", async () => {
    const good = await run(["echo-args", "hi", "there", "--times", "2", "--", "x", "--y"]);
    expect(good).toEqual({
      output: { ok: true, tool: "echo-args", echoed: ["hi", "there"], rest: ["x", "--y"] },
      exitCode: 0,
    });
    expect((await run(["echo-args", "a", "--shout"])).exitCode).toBe(1);
  });

  it("rejects an unknown option, a missing value and a missing positional with a hint", async () => {
    await expect(run(["echo-args", "a", "--nope"])).rejects.toThrow(/Unknown option --nope[\s\S]*--help/u);
    await expect(run(["echo-args", "a", "--times"])).rejects.toThrow(/needs a value/u);
    await expect(run(["echo-args"])).rejects.toThrow(/needs <text\.\.\.>/u);
  });

  it("ships a catalog whose names are unique, kebab-case and described", () => {
    const names = TOOLS.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of TOOLS) {
      expect(tool.name).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u);
      expect(tool.summary.length).toBeGreaterThan(10);
    }
  });
});
