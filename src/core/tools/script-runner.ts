import { existsSync } from "node:fs";
import { join } from "node:path";

import { flagHiddenCharacters } from "src/core/tools/hidden-content.js";
import { redactText } from "src/core/tools/redact.js";
import { MAX_TOOL_OUTPUT } from "src/utils/tool-process.js";
import {
  dependencyEnvName,
  findDependency,
  searchedPlaces,
  type LookupDependencies,
} from "src/core/tools/dependency-lookup.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const ambient = (): LookupDependencies => ({
  platform: process.platform,
  env: process.env,
  execPath: process.execPath,
});

/** Names in `requires` that no searched place can resolve; Harnix never installs them. */
export function missingRequirements(
  requires: readonly string[],
  cwd: string,
  dependencies: LookupDependencies = ambient(),
): string[] {
  return requires.filter((name) => findDependency(name, cwd, dependencies) === undefined);
}

function notFound(tool: ToolDefinition, missing: readonly string[]): ToolUsageError {
  const places = (missing.length === 1 ? searchedPlaces(missing[0] ?? "") : searchedPlaces("<NAME>")).join(", ");
  return new ToolUsageError(
    `Tool ${tool.name} needs ${missing.join(", ")}, which was not found in: ${places}.`,
    `Install it yourself: npm install --save-dev ${missing.join(" ")} (this project) or npm install -g ${missing.join(" ")} (all projects)`,
  );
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
  const lookup: LookupDependencies = { platform: context.platform, env: context.env, execPath: process.execPath };
  const env: Record<string, string> = {};
  const missing: string[] = [];
  for (const name of tool.requires) {
    const hit = findDependency(name, context.cwd, lookup);
    if (hit === undefined) missing.push(name);
    else env[dependencyEnvName(name)] = hit.entry;
  }
  if (missing.length > 0) throw notFound(tool, missing);
  const script = join(context.toolsDir, `${tool.name}.mjs`);
  if (!existsSync(script))
    throw new ToolUsageError(
      `The script of tool ${tool.name} is missing from this install.`,
      "Reinstall @tamtiger/harnix.",
    );
  const result = await context.runProcess(process.execPath, [script, ...argv], {
    cwd: context.cwd,
    outputLimit: MAX_TOOL_OUTPUT,
    ...(Object.keys(env).length === 0 ? {} : { env }),
    ...(tool.timeoutMs === undefined ? {} : { timeoutMs: tool.timeoutMs }),
  });
  const parsed = lastJsonLine(result.output);
  const flagged = (output: ToolOutput, content: unknown): ToolOutput =>
    tool.flagHiddenCharacters === true ? flagHiddenCharacters(output, content) : output;
  if (parsed !== undefined) {
    return flagged({ ...parsed, tool: tool.name }, [parsed.result, parsed.error]);
  }
  const failure: ToolOutput = {
    ok: false,
    tool: tool.name,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
    output: redactText(result.output.slice(-2000)).text,
  };
  return flagged(failure, failure.output);
}
