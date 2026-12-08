import { describe, expect, it } from "vitest";

import { DOCTOR_FINDING_CODES } from "src/core/doctor/finding-codes.js";
import type { DoctorFinding } from "src/core/doctor/findings.js";
import { SCORE_CATEGORIES, SCORE_CHECKS } from "src/core/doctor/score-checks.js";
import { MAX_TOP_ACTIONS, scoreDoctor, type ScoreInput } from "src/core/doctor/score.js";

const found = (code: string, severity: DoctorFinding["severity"] = "warning"): DoctorFinding => ({
  code,
  severity,
  message: "m",
  fixable: false,
});

const base: ScoreInput = { projectInspected: true, globalInspected: true, projectFindings: [], globalFindings: [] };

describe("scoreDoctor", () => {
  it("gives full points in all six categories when there is no finding, and the same score every time", () => {
    const score = scoreDoctor(base);

    expect(score.overall).toBe(score.max);
    expect(score.categories.map((category) => category.id)).toEqual(SCORE_CATEGORIES);
    expect(score.categories.every((category) => category.max > 0 && category.score === category.max)).toBe(true);
    expect(score.topActions).toEqual([]);
    expect(scoreDoctor(base)).toEqual(score);
  });

  it("takes a check's weight from its category when a finding of its codes is present, at any severity", () => {
    const clean = scoreDoctor(base);
    const score = scoreDoctor({ ...base, projectFindings: [found("secret-exposure", "error")] });

    expect(score.overall).toBe(clean.overall - 5);
    expect(score.categories.find((category) => category.id === "security")?.score).toBe(
      (clean.categories.find((category) => category.id === "security")?.score ?? 0) - 5,
    );
    expect(scoreDoctor({ ...base, projectFindings: [found("learning-review-pending", "info")] }).overall).toBe(
      clean.overall - 2,
    );
  });

  it("lists at most three top actions, the heaviest failed checks first and ties by id", () => {
    const score = scoreDoctor({
      ...base,
      projectFindings: [
        "exercise-runbook-missing",
        "secret-exposure",
        "config-invalid",
        "tasks-valid",
        "task-invalid-active",
        "journal-malformed",
      ].map((code) => found(code)),
    });

    expect(score.topActions).toHaveLength(MAX_TOP_ACTIONS);
    expect(score.topActions.map((action) => action.check)).toEqual([
      "no-secrets",
      "project-config-valid",
      "tasks-valid",
    ]);
    expect(score.topActions.every((action) => action.action.length > 0)).toBe(true);
  });

  it("does not count project checks for an uninspected project or platform checks without an installed integration", () => {
    const none = scoreDoctor({ ...base, projectInspected: false, globalInspected: false });
    expect(none).toMatchObject({ overall: 0, max: 0, topActions: [] });

    const globalOnly = scoreDoctor({
      ...base,
      projectInspected: false,
      globalFindings: [found("claude-hook-shell-form", "info")],
    });
    expect(globalOnly.max).toBe(
      SCORE_CHECKS.filter((check) => check.source === "global").reduce((n, c) => n + c.weight, 0),
    );
    expect(globalOnly.topActions.map((action) => action.check)).toEqual(["hook-form"]);
  });
});

describe("score checks", () => {
  it("have unique ids, positive weights and a category from the list", () => {
    expect(new Set(SCORE_CHECKS.map((check) => check.id)).size).toBe(SCORE_CHECKS.length);
    for (const check of SCORE_CHECKS) {
      expect(check.weight).toBeGreaterThan(0);
      expect(SCORE_CATEGORIES).toContain(check.category);
    }
  });

  it("each match at least one known finding code, so no check is dead", () => {
    for (const check of SCORE_CHECKS) {
      expect(
        DOCTOR_FINDING_CODES.some((code) => check.matches(code)),
        check.id,
      ).toBe(true);
    }
  });
});
