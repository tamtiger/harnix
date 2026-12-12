#!/usr/bin/env node

import { Command } from "commander";

import { registerProjectCommands } from "./cli-project-commands.js";
import { registerArchiveCommand } from "./cli-archive-command.js";
import { registerToolCommand } from "./cli-tool-command.js";
import { registerWorkflowCliCommands } from "./cli-workflow-commands.js";
import {
  isHookProtocolInvocation,
  publicCliError,
  redactPublicErrorMessage,
  type ProgramOptions,
} from "./cli-helpers.js";
import { commandHints } from "./cli-hints.js";
import { registerWorkflowCommand } from "./commands/workflow-command.js";
import { packageVersion } from "./version.js";

export type { ProgramOptions, PublicCliErrorV1 } from "./cli-helpers.js";
export { defaultDeveloperId, publicCliError, redactPublicErrorMessage } from "./cli-helpers.js";

export function createProgram(programOptions: ProgramOptions = {}): Command {
  const program = new Command();
  program
    .name("harnix")
    .description(
      "Coding-agent harness with project-local workflow data and user-global Kiro, Antigravity, Codex, Claude Code, OpenCode, and Cursor integrations.",
    )
    .version(packageVersion)
    .showSuggestionAfterError()
    .exitOverride();

  registerProjectCommands(program, programOptions);
  registerWorkflowCliCommands(program, programOptions);
  registerArchiveCommand(program);
  registerToolCommand(program);
  registerWorkflowCommand(program, programOptions);

  return program;
}

export async function runCli(argv = process.argv, programOptions: ProgramOptions = {}): Promise<number> {
  process.exitCode = undefined;
  const hookProtocol = isHookProtocolInvocation(argv);
  const program = createProgram(programOptions);
  if (!hookProtocol) program.configureOutput({ writeErr: () => undefined });
  try {
    await program.parseAsync(argv);
    return typeof process.exitCode === "number" ? process.exitCode : 0;
  } catch (error: unknown) {
    const commanderExit =
      typeof error === "object" && error !== null && "code" in error && String(error.code).startsWith("commander.");
    if (commanderExit && "exitCode" in error && error.exitCode === 0) return 0;
    const exitCode = 2;
    const message = commandHints(program, argv, redactPublicErrorMessage(error));
    if (!commanderExit || !hookProtocol) process.stderr.write(`${message}\n`);
    if (!hookProtocol) process.stdout.write(`${JSON.stringify(publicCliError(message, exitCode))}\n`);
    return exitCode;
  }
}
