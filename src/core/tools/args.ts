import { ToolUsageError, type ParsedToolArgs, type ToolArgSpec } from "src/core/tools/types.js";

/** An argument the tool would ignore is refused: silence reads as "it was used". */
function rejectExtra(
  positionals: readonly string[],
  rest: readonly string[],
  specs: readonly ToolArgSpec[],
  tool: string,
): void {
  const names = specs.filter((spec) => spec.type === "positional").map((spec) => spec.name);
  const values = names.filter((name) => !name.startsWith("--"));
  const extra = values.some((name) => name.includes("...")) ? undefined : positionals[values.length];
  const extraRest = names.length === values.length ? rest[0] : undefined;
  const unused = extra ?? extraRest;
  if (unused === undefined) return;
  throw new ToolUsageError(
    `Tool ${tool} does not take the argument ${JSON.stringify(unused)}.`,
    `harnix tool ${tool} --help lists the arguments.`,
  );
}

/** Splits a tool's arguments by its declared options; an unknown option or a missing value is a usage error. */
export function parseToolArgs(argv: readonly string[], specs: readonly ToolArgSpec[], tool: string): ParsedToolArgs {
  const separator = argv.indexOf("--");
  const head = separator < 0 ? argv : argv.slice(0, separator);
  const rest = separator < 0 ? [] : argv.slice(separator + 1);
  const known = new Map(specs.filter((spec) => spec.type !== "positional").map((spec) => [spec.name, spec]));
  const options: Record<string, string | true> = {};
  const positionals: string[] = [];
  const lists: Record<string, string[]> = {};
  for (let index = 0; index < head.length; index += 1) {
    const token = head[index]!;
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }
    const equals = token.indexOf("=");
    const name = token.split("=", 1)[0]!;
    const spec = known.get(name);
    if (spec === undefined) {
      throw new ToolUsageError(
        `Unknown option ${name} for tool ${tool}.`,
        `harnix tool ${tool} --help lists the options.`,
      );
    }
    if (spec.type === "boolean") {
      options[name] = true;
      continue;
    }
    const value = equals >= 0 ? token.slice(equals + 1) : head[++index];
    if (value === undefined) throw new ToolUsageError(`Option ${name} needs a value.`, `${name} <value>`);
    options[name] = value;
    if (spec.repeatable === true) (lists[name] ??= []).push(value);
  }
  const missing = specs.find(
    (spec) => spec.required === true && spec.type !== "positional" && options[spec.name] === undefined,
  );
  if (missing !== undefined)
    throw new ToolUsageError(`Tool ${tool} needs ${missing.name}.`, `harnix tool ${tool} --help`);
  const positional = specs.find((spec) => spec.type === "positional" && spec.required === true);
  if (positional !== undefined && positionals.length === 0) {
    throw new ToolUsageError(`Tool ${tool} needs ${positional.name}.`, `harnix tool ${tool} --help`);
  }
  rejectExtra(positionals, rest, specs, tool);
  return { options, positionals, rest, ...(Object.keys(lists).length > 0 ? { lists } : {}) };
}
