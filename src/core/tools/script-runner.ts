import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { redactText } from "src/core/tools/redact.js";
import { MAX_TOOL_OUTPUT } from "src/utils/tool-process.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

/** Names in `requires` that the working directory cannot resolve; Harnix never installs them. */
export function missingRequirements(requires: readonly string[], cwd: string): string[] {
  const resolver = createRequire(join(cwd, "noop.js"));
  return requires.filter((name) => {
    try {
      resolver.resolve(name);
      return false;
    } catch {
      return true;
    }
  });
}

function lastJsonLine(output: string): ToolOutput | undefined {
  for (const line of output.trim().split(/\r?\n/u).reverse()) {
    try {
      const value = JSON.parse(line) as unknown;
      if (typeof value === "object" && value !== null && typeof (value as { ok?: unknown }).ok === "boolean") {
        return value as ToolOutput;
      }
    } catch {
      /* not a result line */
    }
  }
  return undefined;
}

/** Runs the packaged `<toolsDir>/<name>.mjs` with this Node, passing the tool's raw arguments. */
export async function runScriptTool(
  tool: ToolDefinition,
  argv: readonly string[],
  context: ToolContext,
): Promise<ToolOutput> {
  const missing = missingRequirements(tool.requires, context.cwd);
  if (missing.length > 0) {
    throw new ToolUsageError(
      `Tool ${tool.name} needs ${missing.join(", ")}, which is not installed here.`,
      `Install it yourself in this project, for example: npm install --save-dev ${missing.join(" ")}`,
    );
  }
  const script = join(context.toolsDir, `${tool.name}.mjs`);
  if (!existsSync(script))
    throw new ToolUsageError(
      `The script of tool ${tool.name} is missing from this install.`,
      "Reinstall @tamtiger/harnix.",
    );
  const result = await context.runProcess(process.execPath, [script, ...argv], {
    cwd: context.cwd,
    outputLimit: MAX_TOOL_OUTPUT,
    ...(tool.timeoutMs === undefined ? {} : { timeoutMs: tool.timeoutMs }),
  });
  const parsed = lastJsonLine(result.output);
  if (parsed !== undefined) return { ...parsed, tool: tool.name };
  return {
    ok: false,
    tool: tool.name,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
    output: redactText(result.output.slice(-2000)).text,
  };
}
