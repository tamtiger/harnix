import { describe, expect, it } from "vitest";

import { parseToolArgs } from "src/core/tools/args.js";

const specs = [
  { name: "--only", type: "string", description: "Subset." },
  { name: "--force", type: "boolean", description: "Force." },
  { name: "--must", type: "string", required: true, description: "Required." },
  { name: "[path]", type: "positional", description: "Path." },
] as const;

describe("parseToolArgs", () => {
  it("accepts --name=value and --name value", () => {
    expect(parseToolArgs(["--must=1", "--only", "a,b", "--force", "p"], specs, "t")).toEqual({
      options: { "--must": "1", "--only": "a,b", "--force": true },
      positionals: ["p"],
      rest: [],
    });
  });

  it("refuses an argument the tool does not take and names it", () => {
    const one = [{ name: "<file>", type: "positional", description: "File." }] as const;
    const many = [{ name: "<file...>", type: "positional", description: "Files." }] as const;
    const command = [{ name: "-- <exe> [args...]", type: "positional", description: "Command." }] as const;
    expect(() => parseToolArgs(["a", "b"], one, "t")).toThrow(/Tool t does not take the argument "b"/u);
    expect(() => parseToolArgs(["x"], [], "t")).toThrow(/does not take the argument "x"/u);
    expect(() => parseToolArgs(["a", "--", "x"], one, "t")).toThrow(/does not take the argument "x"/u);
    expect(() => parseToolArgs(["x", "--", "npm"], command, "t")).toThrow(/does not take the argument "x"/u);
    expect(parseToolArgs(["a", "b"], many, "t").positionals).toEqual(["a", "b"]);
    expect(parseToolArgs(["--", "npm", "test"], command, "t").rest).toEqual(["npm", "test"]);
  });

  it("requires a declared required option", () => {
    expect(() => parseToolArgs(["--force"], specs, "t")).toThrow(/needs --must/u);
  });

  it("keeps every value of a repeatable option, in order", () => {
    const spec = { name: "--link", type: "string", repeatable: true, description: "d" } as const;
    expect(parseToolArgs(["--link", "b", "--link=a"], [spec], "t").lists).toEqual({ "--link": ["b", "a"] });
    expect(parseToolArgs([], [spec], "t").lists).toBeUndefined();
  });
});

describe("parseToolArgs without the '--' a PowerShell shim dropped", () => {
  const command = [
    { name: "--tail", type: "string", description: "Tail." },
    { name: "--force", type: "boolean", description: "Force." },
    { name: "-- <exe> [args...]", type: "positional", description: "Command." },
  ] as const;
  const files = [{ name: "<file...>", type: "positional", description: "Files." }, command[2]] as const;

  it("gives the command every token from its first one on, its own options included", () => {
    const parsed = parseToolArgs(["--tail", "5", "--force", "npm", "--tail", "9", "--x"], command, "t");
    expect(parsed.options).toEqual({ "--tail": "5", "--force": true });
    expect(parsed.rest).toEqual(["npm", "--tail", "9", "--x"]);
    expect(parsed.positionals).toEqual([]);
  });

  it("still refuses a bad harnix option before the command", () => {
    expect(() => parseToolArgs(["--nope", "npm"], command, "t")).toThrow(/Unknown option --nope/u);
    expect(() => parseToolArgs(["--tail"], command, "t")).toThrow(/needs a value/u);
    expect(parseToolArgs(["--force"], command, "t").rest).toEqual([]);
  });

  it("guesses no boundary when files come before the command, and says to quote '--'", () => {
    expect(parseToolArgs(["a.test.ts", "npm"], files, "t").rest).toEqual([]);
    expect(() => parseToolArgs(["a.test.ts", "npm", "--coverage"], files, "t")).toThrow(/type it quoted, '--'/u);
    expect(parseToolArgs(["a.test.ts", "--", "npm"], files, "t").rest).toEqual(["npm"]);
  });
});

describe("an unknown option of a tool that runs a command", () => {
  const runner = [{ name: "--command", type: "positional" as const, description: "Command" }];

  it("says where the flags of the child command go", () => {
    for (const argv of [
      ["--filter", "x", "--", "dotnet", "test"],
      ["--no-build", "dotnet", "test"],
    ])
      expect(() => parseToolArgs(argv, runner, "run-summary")).toThrow("harnix tool run-summary -- <cmd>");
  });
});
