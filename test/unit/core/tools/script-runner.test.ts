import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { HIDDEN_CHARACTERS_NOTE } from "src/core/tools/hidden-content.js";
import { missingRequirements, runScriptTool } from "src/core/tools/script-runner.js";
import type { ToolContext, ToolDefinition } from "src/core/tools/types.js";
import { runToolProcess } from "src/utils/tool-process.js";

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
function fixture(script: string | undefined, requires: string[] = []): { tool: ToolDefinition; context: ToolContext } {
  const cwd = mkdtempSync(join(tmpdir(), "harnix-tool-script-"));
  dirs.push(cwd);
  const toolsDir = join(cwd, "tools");
  mkdirSync(toolsDir);
  if (script !== undefined) writeFileSync(join(toolsDir, "probe.mjs"), script);
  const tool: ToolDefinition = { name: "probe", kind: "script", summary: "A probe script.", requires, args: [] };
  const context: ToolContext = {
    cwd,
    toolsDir,
    platform: process.platform,
    home: ".",
    env: {},
    startProcess: () => {
      throw new Error("no process");
    },
    probePort: () => Promise.resolve(false),
    parsed: { options: {}, positionals: [], rest: [] },
    runProcess: (exe, args, options) => runToolProcess(exe, args, options),
    readStdin: () => Promise.resolve(""),
  };
  return { tool, context };
}

describe("script tools", () => {
  it("runs the packaged script with this Node and returns its last JSON line with the tool name", async () => {
    const { tool, context } = fixture(
      "console.log('noise'); console.log(JSON.stringify({ ok: true, args: process.argv.slice(2) }));",
    );
    expect(await runScriptTool(tool, ["--a", "b"], context)).toEqual({ ok: true, tool: "probe", args: ["--a", "b"] });
  });

  it("reports ok:false with the exit code when the script prints no result line", async () => {
    const { tool, context } = fixture("console.log('boom'); process.exit(4);");
    expect(await runScriptTool(tool, [], context)).toMatchObject({ ok: false, tool: "probe", exitCode: 4 });
  });

  it("answers a missing dependency with an install hint the user runs, and never installs", async () => {
    const { tool, context } = fixture("console.log('{}')", ["harnix-no-such-package-xyz"]);
    expect(missingRequirements(tool.requires, context.cwd)).toEqual(["harnix-no-such-package-xyz"]);
    await expect(runScriptTool(tool, [], context)).rejects.toThrow(
      /was not found[\s\S]*\nGợi ý: Install it yourself[\s\S]*npm install --save-dev harnix-no-such-package-xyz[\s\S]*npm install -g harnix-no-such-package-xyz/u,
    );
  });

  it("names the places searched, with no absolute path, when playwright is nowhere", async () => {
    const { tool, context } = fixture("console.log('{}')", ["playwright"]);
    const failure = await runScriptTool(tool, [], { ...context, env: {}, platform: "linux" }).catch((e: Error) => e);
    const text = (failure as Error).message;
    expect(text).toMatch(/cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH/u);
    expect(text).toContain("npm global");
    expect(text).toContain("npm install --save-dev playwright");
    expect(text).toContain("npm install -g playwright");
    expect(text).not.toContain(context.cwd);
  });

  it("runs a tool whose dependency is only in the npm global folder and hands the entry to the child", async () => {
    const { tool, context } = fixture("console.log('{}')", ["harnix-fake-dep"]);
    const appData = join(context.cwd, "appdata");
    const folder = join(appData, "npm", "node_modules", "harnix-fake-dep");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "package.json"), JSON.stringify({ name: "harnix-fake-dep", main: "index.js" }));
    writeFileSync(join(folder, "index.js"), "module.exports = {};");
    const seen: { env?: Record<string, string> }[] = [];
    const result = await runScriptTool(tool, [], {
      ...context,
      platform: "win32",
      env: { APPDATA: appData },
      runProcess: (_exe, _args, options) => {
        seen.push(options);
        return Promise.resolve({ exitCode: 0, output: '{"ok":true}', timedOut: false, durationMs: 0 });
      },
    });
    expect(result).toMatchObject({ ok: true });
    expect(seen[0]?.env?.HARNIX_TOOL_DEP_HARNIX_FAKE_DEP).toBe(join(folder, "index.js"));
  });

  it("names a script that is absent from the install", async () => {
    const { tool, context } = fixture(undefined);
    await expect(runScriptTool(tool, [], context)).rejects.toThrow(/missing from this install/u);
  });
});

describe("script tools that read untrusted content", () => {
  const line = (result: string): string => `console.log(JSON.stringify({ ok: true, result: ${result} }));`;

  it("flags an invisible character anywhere in the result of a tool that asks for it", async () => {
    const { tool, context } = fixture(line('{ text: "a", items: ["b\\u200Bc"] }'));

    expect(await runScriptTool({ ...tool, flagHiddenCharacters: true }, [], context)).toMatchObject({
      ok: true,
      hiddenCharacters: true,
      note: HIDDEN_CHARACTERS_NOTE,
    });
  });

  it("adds nothing for clean content or for a tool that does not ask", async () => {
    const clean = fixture(line('{ text: "Đã duyệt" }'));
    const dirty = fixture(line('"a\\u200Bb"'));

    expect(await runScriptTool({ ...clean.tool, flagHiddenCharacters: true }, [], clean.context)).not.toHaveProperty(
      "hiddenCharacters",
    );
    expect(await runScriptTool(dirty.tool, [], dirty.context)).not.toHaveProperty("hiddenCharacters");
  });
});

describe("script tools, every path that carries page content", () => {
  const flagged = async (script: string): Promise<Record<string, unknown>> => {
    const { tool, context } = fixture(script);
    return runScriptTool({ ...tool, flagHiddenCharacters: true }, [], context);
  };

  it("flags a failure message, an object key and output that holds no result line", async () => {
    const outputs = [
      await flagged("console.log(JSON.stringify({ ok: false, error: 'a\\u200Bb' }));"),
      await flagged("console.log(JSON.stringify({ ok: true, result: { 'a\\u200Bb': 1 } }));"),
      await flagged("console.log('a\\u200Bb'); process.exit(1);"),
    ];

    for (const output of outputs) expect(output).toMatchObject({ hiddenCharacters: true });
  });
});
