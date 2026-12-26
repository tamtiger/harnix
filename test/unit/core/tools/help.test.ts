import { describe, expect, it } from "vitest";

import { parseToolArgs } from "src/core/tools/args.js";
import { splitCommandLine } from "src/core/tools/command-line.js";
import { TOOLS } from "src/core/tools/registry.js";
import { runTool } from "src/core/tools/run.js";
import type { ToolContext, ToolDefinition } from "src/core/tools/types.js";
import { useToolWorkspace } from "test/support/tool-run.js";
import { buildZip } from "test/support/zip-builder.js";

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

const detailsOf = (name: string) => TOOLS.find((tool) => tool.name === name)?.details;

describe("details of the knowledge, find-polluter and run-summary tools", () => {
  it.each(["knowledge", "find-polluter", "run-summary"])("%s declares example, format and exit codes", (name) => {
    const details = detailsOf(name);
    expect(details?.example).toMatch(/^harnix tool /u);
    expect(details?.format).toBeTruthy();
    expect(details?.exitCodes).toBeTruthy();
  });

  it("knowledge names the stdin report fields and the three actions", () => {
    const details = detailsOf("knowledge");
    for (const field of ["module", "sourcePaths", "facts", "confidence", "evidence"]) {
      expect(details?.format).toContain(field);
    }
    expect(details?.format).toMatch(/path:line/u);
    expect(details?.example).toMatch(/knowledge (save|list|remove)/u);
  });

  it("find-polluter shows the check path, the files and the command after --", () => {
    const example = detailsOf("find-polluter")?.example ?? "";
    expect(example).toMatch(/--check \S+ .+ -- \S+/u);
    expect(detailsOf("find-polluter")?.exitCodes).toMatch(/polluter/iu);
  });

  it("run-summary says the exit code is the command's and what --repeat adds", () => {
    const details = detailsOf("run-summary");
    expect(details?.exitCodes).toMatch(/command/iu);
    expect(details?.format).toMatch(/--repeat/u);
  });

  it("every declared example starts with harnix tool and names the tool it belongs to", () => {
    for (const tool of TOOLS) {
      expect(tool.details?.example, tool.name).toMatch(new RegExp(`^harnix tool .*${tool.name}`, "u"));
    }
  });
});

describe("harnix tool --help", () => {
  it("lists the catalog exactly like a bare harnix tool", async () => {
    const bare = await runTool({ registry: TOOLS, argv: [], context });
    for (const flag of ["--help", "-h"]) {
      await expect(runTool({ registry: TOOLS, argv: [flag], context })).resolves.toEqual(bare);
    }
  });

  it("still rejects an unknown tool name", async () => {
    await expect(runTool({ registry: TOOLS, argv: ["nope-tool"], context })).rejects.toThrow(/Unknown tool nope-tool/u);
  });
});

describe("the example of each tool", () => {
  const workspace = useToolWorkspace();
  const argvOf = (example: string): string[] => splitCommandLine(example).args.slice(1);

  it("parses with the arguments the tool declares", () => {
    for (const tool of TOOLS) {
      // e2e-all shows itself behind with-server, as it is really used.
      const [name, ...argv] = argvOf(tool.details!.example);
      const owner = TOOLS.find((entry) => entry.name === name);
      expect(() => parseToolArgs(argv, owner!.args, owner!.name), tool.name).not.toThrow();
    }
  });

  it.each([
    "guard",
    "office-text",
    "redact",
    "text-check",
    "skill-scan",
    "env-check",
    "peek",
    "port-who",
    "precommit",
    "session-report",
    "knowledge",
  ])("%s runs its own example on a fixture", async (name) => {
    const ws = workspace();
    ws.write(".harnix/config.yaml", "version: 2\n");
    ws.write("build.log", "ok\n");
    ws.write("README.md", "# Shop\n");
    ws.write(".claude/skills/a/SKILL.md", "# A\n");
    ws.write(".env", "A=1\n");
    ws.write(".env.example", "A=\n");
    ws.write("package.json", '{"scripts":{"test":"vitest"}}');
    ws.write(
      "report.xlsx",
      buildZip([
        {
          name: "xl/workbook.xml",
          data: '<workbook><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>',
        },
        {
          name: "xl/_rels/workbook.xml.rels",
          data: '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
        },
        {
          name: "xl/worksheets/sheet1.xml",
          data: '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>',
        },
      ]),
    );
    const { output } = await ws.run(argvOf(TOOLS.find((tool) => tool.name === name)!.details!.example), {
      runProcess: () => Promise.resolve({ exitCode: 0, output: "", durationMs: 1, timedOut: false } as never),
    });
    expect(output.tool).toBe(name);
  });
});
