import { Command } from "commander";
import { describe, expect, it } from "vitest";

import { registerToolCommand } from "src/cli-tool-command.js";

describe("CLI tool command registration", () => {
  it("registers one tool command that takes a name and free arguments and has no subcommands", () => {
    const program = new Command();
    registerToolCommand(program);

    const tool = program.commands.find((command) => command.name() === "tool");

    expect(tool?.registeredArguments.map((argument) => argument.name())).toEqual(["name", "arguments"]);
    expect(tool?.commands).toEqual([]);
  });
});
