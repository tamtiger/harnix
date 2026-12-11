import { describe, expect, it } from "vitest";

import { workflowSkills } from "src/skills/catalog.js";

/**
 * Contract of the three Spec Kit mechanisms adapted into existing skill text (no new command, no new
 * reference): the ambiguity scan, the slice rules and the go/clarify/stop verdict.
 */
const skillByName = new Map(workflowSkills.map((skill) => [skill.name, skill]));

const CASES = [
  {
    id: "ac-1 grilling ambiguity scan",
    read: () => skillByName.get("harnix-plan")?.references["grilling"] ?? "",
    phrases: [
      "Ambiguity scan",
      "Clear",
      "Partial",
      "Missing",
      "at most 5",
      "scope",
      "security",
      "assumed",
      "why it matters",
    ],
  },
  {
    id: "ac-2 plan-critique slice rules",
    read: () => skillByName.get("harnix-plan")?.references["plan-critique"] ?? "",
    phrases: ["independent test", "checkpoint", "[P]", "different files", "same file", "one owner", "negative"],
  },
  {
    id: "ac-3 research verdict",
    read: () => skillByName.get("harnix-research")?.content ?? "",
    phrases: ["`go`", "`clarify`", "`stop`", "cost of doing nothing"],
  },
] as const;

describe("spec-kit adaptations", () => {
  it.each(CASES)("keeps the promised rules of $id", ({ read, phrases }) => {
    const text = read().toLowerCase();
    for (const phrase of phrases) {
      expect(text, `must mention "${phrase}"`).toContain(phrase.toLowerCase());
    }
  });

  it("does not quote Spec Kit prose", () => {
    for (const { read } of CASES) {
      expect(read()).not.toContain("Unit Tests for English");
      expect(read()).not.toContain("NEEDS CLARIFICATION");
    }
  });
});
