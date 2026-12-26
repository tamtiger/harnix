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
