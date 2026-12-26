import { parseToolArgs } from "src/core/tools/args.js";
import { helpEntry } from "src/core/tools/help.js";
import { catalogEntry } from "src/core/tools/registry.js";
import { runScriptTool } from "src/core/tools/script-runner.js";
import { toolForAlias } from "src/core/tools/situations.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { closestMatch } from "src/utils/suggest.js";

export interface ToolRunRequest {
  registry: readonly ToolDefinition[];
  /** `[name, ...arguments]`; empty lists the catalog. */
  argv: readonly string[];
  context: Omit<ToolContext, "parsed">;
}

export interface ToolRunResult {
  output: ToolOutput;
  /** 0 when the tool succeeded; 1 when it ran and found problems. */
  exitCode: number;
}

function find(registry: readonly ToolDefinition[], name: string): ToolDefinition {
  const tool = registry.find((entry) => entry.name === name);
  if (tool !== undefined) return tool;
  const names = registry.map((entry) => entry.name);
  const alias = toolForAlias(name);
  const near = closestMatch(name, names) ?? (alias !== undefined && names.includes(alias) ? alias : undefined);
  throw new ToolUsageError(
    `Unknown tool ${name}.`,
    near === undefined
      ? "harnix tool lists the available tools."
      : `Did you mean ${near}? harnix tool ${near} --help shows it; harnix tool lists the available tools.`,
  );
}

/** Lists the catalog, shows one tool's arguments for `--help`, or runs the tool; never writes outside its own contract. */
export async function runTool(request: ToolRunRequest): Promise<ToolRunResult> {
  const [name, ...argv] = request.argv;
  if (name === undefined || name === "--help" || name === "-h") {
    return { output: { ok: true, tools: request.registry.map(catalogEntry) }, exitCode: 0 };
  }
  const tool = find(request.registry, name);
  if (argv.includes("--help") || argv.includes("-h")) {
    return { output: helpEntry(tool, request.context), exitCode: 0 };
  }
  const parsed = parseToolArgs(argv, tool.args, tool.name);
  const context: ToolContext = { ...request.context, parsed };
  const body =
    tool.kind === "script"
      ? await runScriptTool(tool, argv, context)
      : await (tool.run?.(context) ?? Promise.reject(new ToolUsageError(`Tool ${tool.name} has no implementation.`)));
  const own = tool.exitFromOutput === true && typeof body.exitCode === "number" ? body.exitCode : undefined;
  return { output: { ...body, tool: tool.name }, exitCode: own ?? (body.ok ? 0 : 1) };
}
