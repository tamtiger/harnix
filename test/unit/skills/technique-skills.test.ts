import { describe, expect, it } from "vitest";

import { techniqueSkills } from "src/skills/technique-skills.js";
import { workflowSkills } from "src/skills/catalog.js";
import { TOKEN_BUDGETS, approximateTokens } from "src/templates/harnix/token-budgets.js";
import type { WorkflowStageOwner } from "src/core/workflow/routing.js";

const TOKEN_BUDGET = TOKEN_BUDGETS.techniqueSkill;
const tokens = approximateTokens;

const expectedTechniqueSkillNames = [
  "harnix-verification-gap",
  "harnix-bugfix-preserve",
  "harnix-flaky-test",
  "harnix-migration-safety",
  "harnix-security-lens",
  "harnix-sequential-thinking",
  "harnix-arch-review",
  "harnix-exercise",
] as const;

describe("technique skills catalog", () => {
  it("ships strictly between 5 and 10 technique skills", () => {
    expect(techniqueSkills.length).toBeGreaterThanOrEqual(5);
    expect(techniqueSkills.length).toBeLessThanOrEqual(10);
    expect(techniqueSkills.map((s) => s.name).sort()).toEqual([...expectedTechniqueSkillNames].sort());
  });

  it("follows the agent skills frontmatter specification", () => {
    for (const skill of techniqueSkills) {
      expect(skill.name).toMatch(/^harnix-[a-z0-9-]+$/u);
      expect(skill.description.startsWith("Use when ")).toBe(true);
      expect(skill.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u);
      expect(skill.body.trim().length).toBeGreaterThan(0);
      expect(tokens(skill.content), skill.name).toBeLessThanOrEqual(TOKEN_BUDGET);
    }
  });

  it("states the rationale of each technique skill in its own Evidence and Rationale section", () => {
    for (const skill of techniqueSkills) {
      expect(skill.content, `${skill.name} missing Evidence heading`).toContain("## Evidence and Rationale");
      expect(skill.content, `${skill.name} cites an internal research file`).not.toMatch(/external-research\.md/u);
    }
  });

  it("does not collide with stage owners or workflow routing skills", () => {
    const workflowNames = new Set(workflowSkills.map((s) => s.name));
    const stageOwners: WorkflowStageOwner[] = [
      "harnix-plan",
      "harnix-implement",
      "harnix-verify",
      "harnix-review",
      "harnix-research",
      "harnix-debug",
    ];

    for (const skill of techniqueSkills) {
      expect(workflowNames.has(skill.name)).toBe(false);
      expect(stageOwners.includes(skill.name as WorkflowStageOwner)).toBe(false);
    }
  });

  it("exposes references for skills that declare them", () => {
    const archReview = techniqueSkills.find((s) => s.name === "harnix-arch-review");
    expect(archReview).toBeDefined();
    expect(Object.keys(archReview!.references).sort()).toEqual([
      "domain-briefs",
      "domain-briefs-operations",
      "wbs-consolidation",
    ]);

    const bugfixPreserve = techniqueSkills.find((s) => s.name === "harnix-bugfix-preserve");
    expect(bugfixPreserve).toBeDefined();
    expect(Object.keys(bugfixPreserve!.references).sort()).toEqual(["invariant-debugging"]);

    const flakyTest = techniqueSkills.find((s) => s.name === "harnix-flaky-test");
    expect(flakyTest).toBeDefined();
    expect(Object.keys(flakyTest!.references).sort()).toEqual(["concurrency-isolation"]);

    const migrationSafety = techniqueSkills.find((s) => s.name === "harnix-migration-safety");
    expect(migrationSafety).toBeDefined();
    expect(Object.keys(migrationSafety!.references).sort()).toEqual(["zero-downtime-evolution"]);

    const securityLens = techniqueSkills.find((s) => s.name === "harnix-security-lens");
    expect(securityLens).toBeDefined();
    expect(Object.keys(securityLens!.references).sort()).toEqual(["injection-traversal-guardrails"]);

    const sequentialThinking = techniqueSkills.find((s) => s.name === "harnix-sequential-thinking");
    expect(sequentialThinking).toBeDefined();
    expect(Object.keys(sequentialThinking!.references).sort()).toEqual(["multi-step-tree-search"]);

    const exercise = techniqueSkills.find((s) => s.name === "harnix-exercise");
    expect(exercise).toBeDefined();
    expect(Object.keys(exercise!.references).sort()).toEqual([
      "api",
      "cli",
      "detection",
      "evidence",
      "runbook",
      "safety",
      "web",
    ]);

    const verificationGap = techniqueSkills.find((s) => s.name === "harnix-verification-gap");
    expect(verificationGap).toBeDefined();
    expect(Object.keys(verificationGap!.references).sort()).toEqual([
      "scenario-dimensions",
      "test-audit",
      "verification-blindspots",
    ]);
  });
});
