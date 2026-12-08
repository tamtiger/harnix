import type { DoctorFinding } from "src/core/doctor/findings.js";
import { SCORE_CATEGORIES, SCORE_CHECKS, type ScoreCategoryId } from "src/core/doctor/score-checks.js";
import { compareCodeUnits } from "src/utils/order.js";

export const MAX_TOP_ACTIONS = 3;

export interface DoctorScore {
  /** Points earned over every counted check. */
  overall: number;
  /** Points available over the counted checks. */
  max: number;
  categories: { id: ScoreCategoryId; score: number; max: number }[];
  /** The failed checks worth the most points first (at most three), each with what to do. */
  topActions: { check: string; category: ScoreCategoryId; weight: number; action: string }[];
}

export interface ScoreInput {
  /** Whether the project was inspected (`ready`); without it the project checks are not counted. */
  projectInspected: boolean;
  /** Whether any user-global integration is installed; without one the platform checks are not counted. */
  globalInspected: boolean;
  projectFindings: readonly DoctorFinding[];
  globalFindings: readonly DoctorFinding[];
}

/** Deterministic: the same findings always give the same score, and nothing is read from disk, the clock or the network. */
export function scoreDoctor(input: ScoreInput): DoctorScore {
  const counted = SCORE_CHECKS.filter((check) =>
    check.source === "project" ? input.projectInspected : input.globalInspected,
  );
  const results = counted.map((check) => {
    const findings = check.source === "project" ? input.projectFindings : input.globalFindings;
    return { check, passed: !findings.some((item) => check.matches(item.code)) };
  });
  const categories = SCORE_CATEGORIES.map((id) => {
    const own = results.filter((result) => result.check.category === id);
    return {
      id,
      score: own.filter((result) => result.passed).reduce((sum, result) => sum + result.check.weight, 0),
      max: own.reduce((sum, result) => sum + result.check.weight, 0),
    };
  });
  const topActions = results
    .filter((result) => !result.passed)
    .sort((left, right) => right.check.weight - left.check.weight || compareCodeUnits(left.check.id, right.check.id))
    .slice(0, MAX_TOP_ACTIONS)
    .map(({ check }) => ({ check: check.id, category: check.category, weight: check.weight, action: check.action }));
  return {
    overall: categories.reduce((sum, category) => sum + category.score, 0),
    max: categories.reduce((sum, category) => sum + category.max, 0),
    categories,
    topActions,
  };
}
