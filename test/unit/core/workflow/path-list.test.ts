import { describe, expect, it } from "vitest";

import { assertSinglePaths } from "src/core/workflow/path-list.js";

describe("assertSinglePaths", () => {
  it("takes plain paths and brace globs", () => {
    expect(() => assertSinglePaths("--relevant-path", ["src/a.ts", "src/{b,c}/**", "x/{a,{b,c}}.ts"])).not.toThrow();
    expect(() => assertSinglePaths("--relevant-spec", [])).not.toThrow();
  });

  it.each(["src/a.ts,src/b.ts", "src/{a,b}.ts,src/c.ts", "},a", "src/{a.ts,src/b.ts"])(
    "refuses %s and names the flag",
    (value) => {
      expect(() => assertSinglePaths("--relevant-spec", [value])).toThrow(/--relevant-spec takes one path.*Gợi ý/su);
    },
  );
});
