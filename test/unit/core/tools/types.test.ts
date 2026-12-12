import { describe, expect, it } from "vitest";

import { ToolUsageError } from "src/core/tools/types.js";

describe("ToolUsageError", () => {
  it("puts the hint after the Gợi ý marker the CLI splits on", () => {
    expect(new ToolUsageError("bad", "fix it").message).toBe("bad\nGợi ý: fix it");
    expect(new ToolUsageError("bad").message).toBe("bad");
  });
});
