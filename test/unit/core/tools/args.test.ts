import { describe, expect, it } from "vitest";

import { parseToolArgs } from "src/core/tools/args.js";

const specs = [
  { name: "--only", type: "string", description: "Subset." },
  { name: "--force", type: "boolean", description: "Force." },
  { name: "--must", type: "string", required: true, description: "Required." },
] as const;

describe("parseToolArgs", () => {
  it("accepts --name=value and --name value", () => {
    expect(parseToolArgs(["--must=1", "--only", "a,b", "--force", "p"], specs, "t")).toEqual({
      options: { "--must": "1", "--only": "a,b", "--force": true },
      positionals: ["p"],
      rest: [],
    });
  });

  it("requires a declared required option", () => {
    expect(() => parseToolArgs(["--force"], specs, "t")).toThrow(/needs --must/u);
  });
});
