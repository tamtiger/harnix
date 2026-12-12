import { describe, expect, it } from "vitest";

import { CONFLICT_START, PLACEHOLDER_VALUE, SECRET_RULES } from "src/core/tools/precommit-rules.js";

describe("precommit rules", () => {
  it("has unique rule names and recognizes a conflict start only", () => {
    const names = SECRET_RULES.map((rule) => rule.name);
    expect(new Set(names).size).toBe(names.length);
    expect(CONFLICT_START.test("<<<<<<< HEAD")).toBe(true);
    expect(CONFLICT_START.test(">>>>>>> branch")).toBe(true);
    expect(CONFLICT_START.test("=======")).toBe(false);
    expect(CONFLICT_START.test("x <<<<<<< y")).toBe(false);
  });

  it("treats a placeholder value as no secret", () => {
    expect(PLACEHOLDER_VALUE.test("change-me-please")).toBe(true);
    expect(PLACEHOLDER_VALUE.test("hunter2hunter2")).toBe(false);
  });
});
