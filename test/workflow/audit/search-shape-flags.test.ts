import { describe, expect, it } from "vitest";

import { claudeTool, jsonl } from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";

const shapes = (await import(new URL("../../../scripts/audit/search-shape.mjs", import.meta.url).href)) as {
  shapeOfCommand(command: string): string | undefined;
};

describe("shape of a shell search with flags that take a value", () => {
  it.each([
    ["rg -g '*.cs' PaymentService src", "symbol"],
    ["rg -t cs PaymentService", "symbol"],
    ["rg -A 3 PaymentService src", "symbol"],
    ["grep -rn --include=*.cs PaymentService .", "symbol"],
    ["grep -rn --include '*.cs' PaymentService .", "symbol"],
    ["rg -e PaymentService -g '*.cs'", "symbol"],
    ["rg --glob '*.cs' 'timeout while waiting' src", "text"],
  ])("%s -> %s", (command, shape) => {
    expect(shapes.shapeOfCommand(command)).toBe(shape);
  });
});

describe("claude adapter: Glob is not a content search shape", () => {
  it("records the shape of a Grep call and none for a Glob call", () => {
    const parsed = audit.AGENTS.claude!.parse(
      jsonl(claudeTool("Grep", { pattern: "PaymentService" }, "g1"), claudeTool("Glob", { pattern: "**/*.cs" }, "g2")),
    );
    const lines = parsed.events.map((event) => JSON.stringify(event));
    expect(lines).toContain('{"kind":"searchShape","shape":"symbol","callId":"g1"}');
    expect(lines.some((line) => line.includes('"searchShape"') && line.includes('"g2"'))).toBe(false);
    expect(lines).toContain('{"kind":"search","callId":"g2"}');
  });
});
