import { describe, expect, it } from "vitest";

import { claudeTool, jsonl } from "test/support/audit-fixtures.js";
import type { Event } from "test/support/audit-modules.js";
import { audit } from "test/support/audit-modules.js";

type Counters = Record<string, number | Record<string, number>>;
const metrics = (await import(new URL("../../../scripts/audit/metrics.mjs", import.meta.url).href)) as {
  measureSession(events: unknown[]): Counters;
};
const rates = (await import(new URL("../../../scripts/audit/rates.mjs", import.meta.url).href)) as {
  ratesOf(counters: Counters): Record<string, { n: number; d: number; rate: number | null; confidence: string }>;
};
const shapes = (await import(new URL("../../../scripts/audit/search-shape.mjs", import.meta.url).href)) as {
  shapeOfPattern(pattern: unknown): string;
  shapeOfCommand(command: string): string | undefined;
};

const cmd = (command: string): Event => ({ kind: "command", command, callId: undefined });
const searchShapes = (events: unknown[]) => measure(events).searchShapes as Record<string, number>;
const measure = (events: unknown[]): Counters => metrics.measureSession(events);

describe("search shape classifier", () => {
  it("tells one identifier, several identifiers, a path pattern and free text apart", () => {
    expect(shapes.shapeOfPattern("PaymentService")).toBe("symbol");
    expect(shapes.shapeOfPattern("PaymentService|RefundService")).toBe("multiSymbol");
    expect(shapes.shapeOfPattern("**/*.cs")).toBe("path");
    expect(shapes.shapeOfPattern("src/core")).toBe("path");
    expect(shapes.shapeOfPattern("failed to open .* file")).toBe("text");
    expect(shapes.shapeOfPattern("x")).toBe("text");
    expect(shapes.shapeOfPattern(undefined)).toBe("text");
  });

  it("reads the pattern of a recursive shell search and ignores a command that is not one", () => {
    expect(shapes.shapeOfCommand("grep -rn PaymentService src")).toBe("symbol");
    expect(shapes.shapeOfCommand("rg 'PaymentService|RefundService' src")).toBe("multiSymbol");
    expect(shapes.shapeOfCommand('Select-String -Path src -Pattern "timeout while"')).toBe("text");
    expect(shapes.shapeOfCommand("git status")).toBeUndefined();
  });
});

describe("search shape counters (ac-1)", () => {
  it("counts every search by shape and keeps repo-map calls out of them", () => {
    const events = [
      cmd("grep -rn PaymentService src"),
      cmd("rg 'A1b|C2d' src"),
      cmd("harnix repo-map --refs PaymentService"),
      { kind: "search", callId: "g1" },
      { kind: "searchShape", shape: "symbol", callId: "g1" },
      { kind: "search", callId: "g2" },
      { kind: "searchShape", shape: "path", callId: "g2" },
    ];
    expect(searchShapes(events)).toEqual({ symbol: 2, multiSymbol: 1, path: 1, text: 0 });
    expect(measure(events).searchCalls).toBe(4);
  });

  it("counts whole reads of a source file and the files read at all", () => {
    const events = [
      { kind: "read", path: "/r/src/a.ts" },
      { kind: "read", path: "/r/src/b.cs", range: "10:50" },
      { kind: "read", path: "/r/README.md" },
    ];
    const counters = measure(events);
    expect(counters.sourceReads).toBe(2);
    expect(counters.wholeSourceReads).toBe(1);
  });

  it("derives shape rates with n, d and confidence and never trusts a small sample", () => {
    const counters = measure([cmd("grep -rn PaymentService src"), cmd("rg 'free text here' src")]);
    const result = rates.ratesOf(counters);
    expect(result.symbolSearchShare).toMatchObject({ n: 1, d: 2, rate: 0.5, confidence: "low" });
    expect(result.wholeSourceReadShare?.confidence).toBe("low");
  });
});

describe("claude adapter: shape and hook records without content (ac-1)", () => {
  it("emits the shape of a Grep call and a hook record, never the pattern", () => {
    const hook = {
      type: "attachment",
      cwd: "/work/repo",
      attachment: { type: "hook_success", hookEvent: "PreToolUse", content: "Harnix: for a symbol use ..." },
    };
    const foreign = {
      type: "attachment",
      cwd: "/work/repo",
      attachment: { type: "hook_success", hookEvent: "PreToolUse", content: "other tool" },
    };
    const parsed = audit.AGENTS.claude!.parse(
      jsonl(
        claudeTool("Grep", { pattern: "PaymentService" }, "g1"),
        claudeTool("Glob", { pattern: "**/*.cs" }, "g2"),
        hook,
        foreign,
      ),
    );
    const kinds = parsed.events.map((event) => JSON.stringify(event));
    expect(kinds).toContain('{"kind":"searchShape","shape":"symbol","callId":"g1"}');
    expect(kinds).toContain('{"kind":"hook","event":"PreToolUse"}');
    expect(kinds.filter((line) => line.includes('"hook"'))).toHaveLength(1);
    expect(kinds.join("")).not.toContain("PaymentService");
  });

  it("counts the hook reminders by event", () => {
    const counters = measure([
      { kind: "hook", event: "PreToolUse" },
      { kind: "hook", event: "UserPromptSubmit" },
      { kind: "hook", event: "PreToolUse" },
    ]);
    expect(counters.hookReminders).toEqual({ PreToolUse: 2, UserPromptSubmit: 1 });
  });
});
