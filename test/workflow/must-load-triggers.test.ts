import { describe, expect, it } from "vitest";

import { workflowSkills } from "src/templates/harnix/workflow.js";

/**
 * References that an agent was seen not to load when they were an optional pointer. Each sentence that points to one
 * must say MUST and carry the condition that triggers it, the way `dotnet-microservices` does.
 */
const MUST_LOAD = [
  { skill: "harnix-plan", topic: "ready-review" },
  { skill: "harnix-plan", topic: "epic" },
  { skill: "harnix-plan", topic: "delegation" },
  { skill: "harnix-implement", topic: "discoveries" },
  { skill: "harnix-implement", topic: "brownfield" },
  { skill: "harnix-implement", topic: "feedback" },
  { skill: "harnix-verify", topic: "evidence" },
] as const;

const contentOf = (skill: string): string =>
  workflowSkills.find((candidate) => candidate.name === skill)?.content ?? "";

function sentencesPointingTo(content: string, pointer: string): string[] {
  return content
    .split("\n")
    .flatMap((line) => line.split(/(?<=[.:;])\s+(?=[A-Z*`])/u))
    .filter((sentence) =>
      new RegExp(`${pointer.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?![-\\w])`, "u").test(sentence),
    );
}

describe("must-load reference triggers", () => {
  it("leaves pre-ready-risk optional: the ready gate itself asks its three questions", () => {
    const sentences = sentencesPointingTo(
      contentOf("harnix-plan"),
      "harnix skill harnix-plan --reference pre-ready-risk",
    );

    expect(sentences).toHaveLength(1);
    expect(sentences[0]).not.toMatch(/\bMUST\b/u);
  });

  it.each(MUST_LOAD)("makes the pointer to $skill $topic a MUST with its condition", ({ skill, topic }) => {
    const sentences = sentencesPointingTo(contentOf(skill), `harnix skill ${skill} --reference ${topic}`);

    expect(sentences.length).toBeGreaterThan(0);
    for (const sentence of sentences) expect(sentence).toMatch(/\bMUST\b/u);
  });
});
