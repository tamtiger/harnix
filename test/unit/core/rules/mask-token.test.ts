import { describe, expect, it } from "vitest";

import { blockComment, quoted, untilLineEnd } from "src/core/rules/mask-token.js";

describe("mask tokens", () => {
  it("ends a string at its quote or its line, and a comment at its mark or never", () => {
    expect(quoted("'a\\'b' c", 0, "'", false)).toMatchObject({ end: 6, complete: true });
    expect(quoted("'a\nb", 0, "'", false)).toMatchObject({ end: 2, complete: true });
    expect(blockComment("/* a */ b", 0)).toMatchObject({ end: 7, complete: true });
    expect(blockComment("/* a", 0)).toMatchObject({ end: 4, complete: false });
    expect(untilLineEnd("// a\nb", 0)).toBe(4);
  });
});
