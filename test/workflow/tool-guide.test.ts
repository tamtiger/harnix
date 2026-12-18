import { describe, expect, it } from "vitest";

import { TOOLS } from "src/core/tools/registry.js";
import { canonicalSkills } from "src/skills/catalog.js";

// A packaged tool the agent never hears about is never run. Every tool is named in the `tools` reference of
// `harnix-verify`, or has another home that is named here with the reason.
const OTHER_HOME: Readonly<Record<string, string>> = {
  guard: "the PreToolUse hook names it for a destructive command",
  knowledge: "harnix-plan reference delegation owns saving and reading module knowledge",
  "find-polluter": "harnix-flaky-test owns it",
  "session-report": "maintainer audit of past sessions, not a workflow stage",
};

function skill(name: string) {
  const found = canonicalSkills.find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`skill ${name} is missing`);
  return found;
}

const guide = skill("harnix-verify").references?.tools ?? "";

describe("tool usage guide", () => {
  it("ships the tools reference of harnix-verify", () => {
    expect(guide.length).toBeGreaterThan(200);
  });

  it("names every packaged tool or gives it another documented home", () => {
    const unnamed = TOOLS.map((tool) => tool.name).filter(
      (name) => OTHER_HOME[name] === undefined && !guide.includes(`\`${name}\``),
    );
    expect(unnamed).toEqual([]);
  });

  it("keeps the other-home list free of tools that no longer exist or are already in the guide", () => {
    const names = new Set(TOOLS.map((tool) => tool.name));
    const stale = Object.keys(OTHER_HOME).filter((name) => !names.has(name) || guide.includes(`\`${name}\``));
    expect(stale).toEqual([]);
  });

  it("names the repeat option and the third-party scan where the agent decides", () => {
    expect(guide).toContain("--repeat");
    expect(guide).toContain("`skill-scan`");
  });

  it.each(["harnix-implement", "harnix-verify"])("points to the guide once from %s", (name) => {
    const pointer = skill(name).content.match(/--reference tools\b/g) ?? [];
    expect(pointer).toHaveLength(1);
  });
});
