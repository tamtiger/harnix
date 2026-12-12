import type { Command } from "commander";

import { toolCommand, type ToolCommandDependencies } from "./commands/tool.js";

export function registerToolCommand(program: Command, dependencies: ToolCommandDependencies = {}): void {
  // Without this Commander refuses passThroughOptions, which lets a tool receive its own options and a bare --.
  program.enablePositionalOptions();
  program
    .command("tool")
    .description("Run a packaged tool (harnix tool lists them; harnix tool <name> --help shows its arguments)")
    .argument("[name]", "Tool name")
    .argument("[arguments...]", "Arguments of the tool")
    .allowUnknownOption()
    .passThroughOptions()
    .helpOption(false)
    .action(async (name: string | undefined, rest: string[]) => {
      const argv = name === undefined ? [] : [name, ...rest];
      const result = await toolCommand(process.cwd(), argv, dependencies);
      process.stdout.write(`${JSON.stringify(result.output)}\n`);
      if (result.exitCode !== 0) process.exitCode = result.exitCode;
    });
}
