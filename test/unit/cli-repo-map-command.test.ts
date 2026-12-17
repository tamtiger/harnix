import { Command } from "commander";
import { describe, expect, it } from "vitest";

import { registerRepoMapCommand } from "src/cli-repo-map-command.js";

describe("registerRepoMapCommand", () => {
  it("registers one repo-map command with the context and changed modes beside the older ones", () => {
    const program = new Command();
    registerRepoMapCommand(program);
    const command = program.commands.find((entry) => entry.name() === "repo-map");
    const flags = command?.options.map((option) => option.long);
    expect(program.commands).toHaveLength(1);
    expect(flags).toEqual(expect.arrayContaining(["--context", "--changed", "--query", "--outline", "--refs"]));
    expect(command?.options.find((option) => option.long === "--changed")?.description).toContain("<base>..<head>");
  });
});
