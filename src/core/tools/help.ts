import { findDependency } from "src/core/tools/dependency-lookup.js";
import { catalogEntry } from "src/core/tools/registry.js";
import type { ToolContext, ToolDefinition, ToolOutput } from "src/core/tools/types.js";

type LookupContext = Pick<ToolContext, "cwd" | "platform" | "env">;

/** One required package: whether this machine resolves it (the same read-only lookup a run uses) and how to install it. */
function requirement(name: string, context: LookupContext): Record<string, unknown> {
  const hit = findDependency(name, context.cwd, {
    platform: context.platform,
    env: context.env,
    execPath: process.execPath,
  });
  return {
    name,
    found: hit !== undefined,
    installHint: `npm install --save-dev ${name} (this project) or npm install -g ${name} (all projects)`,
  };
}

/** The `--help` answer: the catalog entry plus the tool's details and the state of each package it requires. */
export function helpEntry(tool: ToolDefinition, context: LookupContext): ToolOutput {
  return {
    ok: true,
    ...catalogEntry(tool),
    ...(tool.details === undefined ? {} : { details: tool.details }),
    ...(tool.requires.length === 0 ? {} : { requirements: tool.requires.map((name) => requirement(name, context)) }),
  };
}
