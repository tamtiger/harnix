import { describe, expect, it } from "vitest";

import { splitCommandLine } from "src/core/tools/command-line.js";

describe("splitCommandLine", () => {
  it("splits on blanks and keeps quoted groups and empty quoted arguments", () => {
    expect(splitCommandLine('npm run dev -- --name "a b" \'c d\' ""')).toEqual({
      executable: "npm",
      args: ["run", "dev", "--", "--name", "a b", "c d", ""],
    });
  });

  it("does not interpret shell syntax: operators stay ordinary text", () => {
    expect(splitCommandLine("node a.js && rm -rf /").args).toEqual(["a.js", "&&", "rm", "-rf", "/"]);
  });

  it("rejects an empty command and an unclosed quote with a hint", () => {
    expect(() => splitCommandLine("   ")).toThrow(/empty/u);
    expect(() => splitCommandLine('node "x')).toThrow(/unclosed quote/u);
  });
});
