import { describe, expect, it } from "vitest";

import { workflowSkills } from "src/skills/catalog.js";
import { techniqueSkills } from "src/skills/technique-skills.js";

/**
 * Contract of the review, debug, verify, plan and implement wording taken from AgentKit ideas: each new reference is
 * registered and pointed to by exactly one line, and each text keeps the rules promised.
 */
const skillByName = new Map([...workflowSkills, ...techniqueSkills].map((skill) => [skill.name, skill]));
const lower = (text: string): string => text.toLowerCase();

function reference(skill: string, topic: string): string {
  return skillByName.get(skill)?.references[topic] ?? "";
}

function expectPhrases(text: string, label: string, phrases: readonly string[]): void {
  expect(text, `${label} must exist`).not.toBe("");
  for (const phrase of phrases) expect(lower(text), `${label} must mention "${phrase}"`).toContain(lower(phrase));
}

function expectOnePointer(skill: string, topic: string): void {
  expect(Object.keys(skillByName.get(skill)?.references ?? {})).toContain(topic);
  const pointer = `harnix skill ${skill} --reference ${topic}`;
  const lines = (skillByName.get(skill)?.content ?? "").split("\n");
  expect(
    lines.filter((line) => line.includes(pointer)),
    `${skill} pointer to ${topic}`,
  ).toHaveLength(1);
}

describe("review disclosure gate", () => {
  const text = reference("harnix-review", "disclosure");

  it("asks four questions before a finding and drops one without a file:line", () => {
    expectPhrases(text, "disclosure", ["four questions", "file:line", "failure scenario", "surrounding", "defensible"]);
  });

  it("makes HIGH and CRITICAL need code, a scenario and why the guard does not stop it, else lowers them", () => {
    expectPhrases(text, "disclosure", ["HIGH", "CRITICAL", "existing guard", "lower"]);
  });

  it("lists what is not reported and says no finding is a valid result", () => {
    expectPhrases(text, "disclosure", ["style", "naming", "magic number", "no finding is a valid result"]);
  });
});

describe("review anti-slop reference", () => {
  const text = reference("harnix-review", "anti-slop");

  it("is registered and pointed to by exactly one line", () => {
    expectOnePointer("harnix-review", "anti-slop");
  });

  it("catalogs structure, micro and process slop with grep recipes and the concrete-cost rule", () => {
    expectPhrases(text, "anti-slop", [
      "structure",
      "micro",
      "process",
      "eslint-disable",
      "generic file name",
      "concrete cost",
      "swallowed",
      "stale comment",
    ]);
  });
});

describe("review finding-triage additions", () => {
  const text = reference("harnix-review", "finding-triage");

  it("separates EXTRA from WARN against the spec and never removes extra work itself", () => {
    expectPhrases(text, "finding-triage", ["EXTRA", "WARN", "tell the user", "never remove"]);
  });

  it("uses a fresh reviewer each round with an objective PASS or FAIL, and a skeptical verifier", () => {
    expectPhrases(text, "finding-triage", ["fresh reviewer", "PASS", "FAIL", "try to disprove"]);
  });

  it("batches every clarifying question before any fix", () => {
    expectPhrases(text, "finding-triage", ["one batch", "before fixing"]);
  });
});

describe("debug root-cause gate", () => {
  const text = reference("harnix-debug", "root-cause-gate");

  it("is registered and pointed to by exactly one line", () => {
    expectOnePointer("harnix-debug", "root-cause-gate");
  });

  it("has the six items, proves the regression by undoing the fix and treats a timeout as unverified", () => {
    expectPhrases(text, "root-cause-gate", [
      "symptom",
      "reproduction",
      "expected",
      "file:line",
      "why now",
      "blast radius",
      "undo the fix",
      "timeout",
      "unverified",
    ]);
  });
});

describe("verify evidence and task-state additions", () => {
  it("labels measured numbers and never counts an inconclusive result as a pass", () => {
    expectPhrases(reference("harnix-verify", "evidence"), "evidence", [
      "measured",
      "inferred",
      "guessed",
      "inconclusive",
    ]);
  });

  it("asks to reconfirm every pending approval after compaction or resume", () => {
    expectPhrases(reference("harnix-verify", "task-state"), "task-state", [
      "compaction",
      "pending approval",
      "never treat",
    ]);
  });
});

describe("plan and implement reference additions", () => {
  it("triages a request into five outcomes including not worth doing and stops before a task", () => {
    expectPhrases(reference("harnix-plan", "decision-discipline"), "decision-discipline", [
      "five outcomes",
      "not worth doing",
      "before creating a task",
    ]);
  });

  it("gives an options table with a give-up condition and a review signal", () => {
    expectPhrases(reference("harnix-plan", "decision-discipline"), "decision-discipline", [
      "options table",
      "give-up condition",
      "review signal",
    ]);
  });

  it("has a non-interactive fallback: safe default when reversible, stop for security", () => {
    expectPhrases(reference("harnix-plan", "decision-discipline"), "decision-discipline", [
      "non-interactive",
      "reversible",
      "security",
    ]);
  });

  it("gathers missing inputs in one pass", () => {
    expectPhrases(reference("harnix-plan", "grilling"), "grilling", ["one pass", "prerequisite"]);
  });

  it("defines Done means as an observable end state including cleanup", () => {
    expectPhrases(reference("harnix-plan", "ready-review"), "ready-review", ["done means", "observable", "cleanup"]);
  });

  it("closes the stop conditions of an unattended handoff and never weakens a test", () => {
    expectPhrases(reference("harnix-implement", "discoveries"), "discoveries", [
      "unattended",
      "stop condition",
      "never weaken a test",
    ]);
  });

  it("names the number of callers and searches before reading a window", () => {
    expectPhrases(reference("harnix-implement", "brownfield"), "brownfield", [
      "number of callers",
      "update all call sites",
      "search first",
      "window",
    ]);
  });

  it("confirms the scope with the user before a bulk edit", () => {
    expectPhrases(reference("harnix-implement", "brownfield"), "brownfield", [
      "bulk edit",
      "number of files",
      "confirm that scope",
    ]);
  });
});
