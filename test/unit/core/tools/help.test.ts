import { describe, expect, it } from "vitest";

import { TOOLS } from "src/core/tools/registry.js";
import { runTool } from "src/core/tools/run.js";
import type { ToolContext, ToolDefinition } from "src/core/tools/types.js";

const context: ToolContext = {
  cwd: ".",
  parsed: { options: {}, positionals: [], rest: [] },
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
const plain: ToolDefinition = { name: "plain", kind: "builtin", summary: "s", requires: [], args: [] };
const needy: ToolDefinition = {
  name: "needy",
  kind: "script",
  summary: "s",
  requires: ["harnix-no-such-package-xyz"],
  args: [],
  details: { example: "harnix tool needy --x", format: "a script", exitCodes: "0 ok, 1 failed" },
};
const help = async (tool: ToolDefinition) =>
  (await runTool({ registry: [tool], argv: [tool.name, "--help"], context })).output;

describe("tool --help details and requirements", () => {
  it("adds details and the lookup state of each required package", async () => {
    const output = await help(needy);
    expect(output.details).toEqual(needy.details);
    expect(output.requirements).toEqual([
      {
        name: "harnix-no-such-package-xyz",
        found: false,
        installHint:
          "npm install --save-dev harnix-no-such-package-xyz (this project) or npm install -g harnix-no-such-package-xyz (all projects)",
      },
    ]);
  });

  it("adds neither field for a tool without details and requires", async () => {
    const output = await help(plain);
    expect(Object.keys(output)).not.toContain("details");
    expect(Object.keys(output)).not.toContain("requirements");
  });

  it("keeps the catalog list free of details and requirements", async () => {
    const { output } = await runTool({ registry: [needy], argv: [], context });
    const entry = (output.tools as Record<string, unknown>[])[0] ?? {};
    expect(Object.keys(entry).sort()).toEqual(["args", "kind", "name", "requires", "summary"]);
  });

  it.each(["e2e-all", "browser", "with-server"])("%s declares an example, a format and exit codes", (name) => {
    const tool = TOOLS.find((entry) => entry.name === name);
    expect(tool?.details?.example).toMatch(/^harnix tool /u);
    expect(tool?.details?.exitCodes).toBeTruthy();
    expect(tool?.details?.format).toBeTruthy();
  });

  it("e2e-all states the script shape and that it does not build", () => {
    const details = TOOLS.find((entry) => entry.name === "e2e-all")?.details;
    expect(details?.format).toMatch(/default async \(\{ page, ctx, open, args \}\)/u);
    expect(details?.format).toMatch(/does not build/iu);
  });
});
