import { describe, expect, it } from "vitest";

import { readCursor } from "src/core/tools/session/cursor.js";

describe("Cursor", () => {
  it("is reported as unsupported with a reason instead of guessed numbers", () => {
    expect(readCursor()).toEqual({
      platform: "cursor",
      supported: false,
      reason: "No readable Cursor transcript format has been verified, so nothing is counted for Cursor.",
    });
  });
});
