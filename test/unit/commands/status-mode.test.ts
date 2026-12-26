import { describe, expect, it } from "vitest";

import { splitHint } from "src/cli-hints.js";
import { resolveStatusMode } from "src/commands/status-mode.js";

describe("resolveStatusMode", () => {
  it("picks the projection from the flags, workspace first, then checks, criteria, summary and explain", () => {
    expect(resolveStatusMode({}, false)).toBe("plain");
    expect(resolveStatusMode({ explain: true }, false)).toBe("explain");
    expect(resolveStatusMode({ summary: true, explain: true }, false)).toBe("summary");
    expect(resolveStatusMode({ criteria: true }, false)).toBe("criteria");
    expect(resolveStatusMode({ checks: true }, false)).toBe("checks");
    expect(resolveStatusMode({ workspace: true }, false)).toBe("workspace");
    expect(resolveStatusMode({ workspace: "../sub" }, false)).toBe("workspace");
  });

  it("refuses a standalone projection combined with another option, naming them", () => {
    expect(() => resolveStatusMode({ workspace: true, checks: true }, false)).toThrow(
      "--workspace cannot be combined with --explain, --summary, --criteria, --checks or --limit.",
    );
    expect(() => resolveStatusMode({ checks: true, summary: true }, false)).toThrow(
      "--checks cannot be combined with --explain, --summary, --criteria or --limit.",
    );
    expect(() => resolveStatusMode({ criteria: true }, true)).toThrow(
      "--criteria cannot be combined with --explain, --summary or --limit.",
    );
  });

  it("answers a refused combination with commands that run as written", () => {
    const refusal = (flags: Parameters<typeof resolveStatusMode>[0], limit = false) => {
      try {
        resolveStatusMode(flags, limit);
      } catch (error: unknown) {
        return splitHint((error as Error).message).hint;
      }
      return undefined;
    };

    expect(refusal({ checks: true, criteria: true })).toBe(
      "run them one at a time: harnix status --checks; harnix status --criteria",
    );
    expect(refusal({ criteria: true, summary: true, explain: true })).toBe(
      "run them one at a time: harnix status --criteria; harnix status --explain; harnix status --summary",
    );
    expect(refusal({ checks: true, summary: true, task: "20260101-000000-a" })).toBe(
      "run them one at a time: harnix status --checks --task 20260101-000000-a; harnix status --summary --task 20260101-000000-a",
    );
    expect(refusal({ criteria: true }, true)).toBe("drop --limit: harnix status --criteria");
    expect(refusal({ workspace: "../sub", checks: true })).toBe(
      "run them one at a time: harnix status --workspace ../sub; harnix status --checks",
    );
  });
});
