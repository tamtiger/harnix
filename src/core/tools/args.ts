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

const QUOTE_SEPARATOR = "PowerShell drops a bare --: type it quoted, '--', before the command.";

/**
 * The PowerShell shim pnpm writes drops the first bare `--`. A tool whose only positional is a command still knows where
 * it starts: the first token that is neither an option nor an option value. With files before the command nothing tells
 * them apart, so only the hint of a refusal can say how to keep the separator.
 */
function separatorUse(specs: readonly ToolArgSpec[], argv: readonly string[]): "kept" | "command" | "ambiguous" {
  const positionals = specs.filter((spec) => spec.type === "positional");
  if (argv.includes("--") || !positionals.some((spec) => spec.name.startsWith("--"))) return "kept";
  return positionals.length === 1 ? "command" : "ambiguous";
}

/** An unknown option of a tool that runs a command is most likely a flag of that command, written before `--`. */
function separatorHint(specs: readonly ToolArgSpec[], use: string, tool: string, name: string): string {
  if (!specs.some((spec) => spec.type === "positional" && spec.name.startsWith("--"))) return "";
  const move = ` A flag of the command being run goes after --: harnix tool ${tool} -- <cmd> ${name}.`;
  return use === "ambiguous" ? `${move} ${QUOTE_SEPARATOR}` : move;
}

/** Splits a tool's arguments by its declared options; an unknown option or a missing value is a usage error. */
export function parseToolArgs(argv: readonly string[], specs: readonly ToolArgSpec[], tool: string): ParsedToolArgs {
  const separator = argv.indexOf("--");
  const head = separator < 0 ? argv : argv.slice(0, separator);
  let rest = separator < 0 ? [] : argv.slice(separator + 1);
  const use = separatorUse(specs, argv);
  const known = new Map(specs.filter((spec) => spec.type !== "positional").map((spec) => [spec.name, spec]));
  const options: Record<string, string | true> = {};
  const positionals: string[] = [];
  const lists: Record<string, string[]> = {};
  for (let index = 0; index < head.length; index += 1) {
    const token = head[index]!;
    if (!token.startsWith("--")) {
      if (use === "command") {
        rest = head.slice(index);
        break;
      }
      positionals.push(token);
      continue;
    }
    const equals = token.indexOf("=");
    const name = token.split("=", 1)[0]!;
    const spec = known.get(name);
    if (spec === undefined) {
      throw new ToolUsageError(
        `Unknown option ${name} for tool ${tool}.`,
        `harnix tool ${tool} --help lists the options.${separatorHint(specs, use, tool, name)}`,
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
