import { Command } from "commander";
import { describe, expect, it } from "vitest";

import { registerLeftoversCommand } from "src/cli-leftovers-command.js";

const program = (): Command => {
  const root = new Command().exitOverride();
  registerLeftoversCommand(root);
  return root;
};

describe("CLI leftovers command registration", () => {
  it("registers one leftovers command with its six options", () => {
    const command = program().commands.find((item) => item.name() === "leftovers");

    expect(command?.options.map((option) => option.long)).toEqual([
      "--days",
      "--limit",
      "--include-done",
      "--done",
      "--note",
      "--reopen",
    ]);
  });

  it.each([
    [["--days", "0"], /--days must be an integer between 1 and 3650/u],
    [["--days", "1.5"], /--days must be/u],
    [["--limit", "101"], /--limit must be an integer between 1 and 100/u],
  ])("refuses %j", async (args, message) => {
    await expect(program().parseAsync(["leftovers", ...args], { from: "user" })).rejects.toThrow(message);
  });
});
