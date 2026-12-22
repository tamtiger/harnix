import { describe, expect, it } from "vitest";

import { TECHNIQUE_TRIGGERS } from "src/core/workflow/technique-triggers.js";

const matching = (text: string): string[] =>
  TECHNIQUE_TRIGGERS.filter(([, pattern]) => pattern.test(text)).map(([skill]) => skill);

describe("TECHNIQUE_TRIGGERS", () => {
  it.each([
    ["prisma/migrations/001.sql", "harnix-migration-safety"],
    ["chặn path traversal", "harnix-security-lens"],
    ["authentication flow", "harnix-security-lens"],
    ["xem lại kiến trúc", "harnix-arch-review"],
  ])("reads %s as %s", (text, skill) => {
    expect(matching(text)).toEqual([skill]);
  });

  it("ignores words that only contain a trigger", () => {
    expect(matching("author search schema research")).toEqual([]);
  });
});
