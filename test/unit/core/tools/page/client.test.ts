import { Script } from "node:vm";

import { describe, expect, it } from "vitest";

import { COPY_SCRIPT, REVIEW_SCRIPT } from "src/core/tools/page/client.js";

describe("page scripts", () => {
  it.each([
    ["copy", COPY_SCRIPT],
    ["review", REVIEW_SCRIPT],
  ])("the %s script parses, writes text only and reaches no network", (_name, script) => {
    expect(() => new Script(script)).not.toThrow();
    expect(script).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/u);
    expect(script).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:/u);
    expect(script).not.toContain("</script");
  });
});
