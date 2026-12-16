import { describe, expect, it } from "vitest";

import { intOption } from "src/core/tools/int-option.js";
import { ToolUsageError } from "src/core/tools/types.js";

describe("intOption", () => {
  it("returns an integer inside the range, or the fallback when the option is absent", () => {
    expect(intOption("7", "--n", 1, 10)).toBe(7);
    expect(intOption(undefined, "--n", 1, 10, 3)).toBe(3);
  });

  it("refuses a missing value without fallback, a non-integer and a value outside the range", () => {
    for (const value of [undefined, "x", "1.5", "0", "11", true] as const) {
      expect(() => intOption(value, "--n", 1, 10)).toThrow(ToolUsageError);
    }
    expect(() => intOption("11", "--n", 1, 10)).toThrow("--n must be an integer from 1 to 10.");
  });
});
