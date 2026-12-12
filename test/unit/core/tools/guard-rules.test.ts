import { describe, expect, it } from "vitest";

import { GUARD_RULES, segmentsOf } from "src/core/tools/guard-rules.js";

describe("guard rules", () => {
  it("names every rule once and gives each a reason", () => {
    const names = GUARD_RULES.map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
    expect(GUARD_RULES.every((rule) => rule.reason.length > 5)).toBe(true);
  });

  it("splits a shell line on chaining and pipes, removes quotes and lower-cases", () => {
    expect(segmentsOf('Echo "A" && RM  -rf x | cat; ls', "shell")).toEqual(["echo a", "rm -rf x", "cat", "ls"]);
  });

  it("drops SQL comments and string literals before splitting statements", () => {
    expect(segmentsOf("SELECT 'a;b' -- c\n; /* x */ DROP TABLE t", "sql")).toEqual(["select ''", "drop table t"]);
  });
});
