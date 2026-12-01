import type { TaskRecord } from "src/core/tasks/task.js";

import { hasExerciseCheck, surfacePaths } from "./exercise-advisory.js";

/**
 * Just-in-time pointers to a skill, printed where the decision happens instead of in a list at the end of a skill text
 * that an agent may never read. Each is one fixed line, advisory only: it changes no `valid`, exit code or record.
 */

/** Printed on stderr after a failing `--run-check`; a reproducible failure belongs to the debug skill. */
export const FAILED_CHECK_HINT =
  "a failing check that you can reproduce belongs to the debug skill: load it with `harnix skill harnix-debug --raw`.";

/** A Full task entering ready repeats the self-review from the plan skill before `--reviewed`. */
export function readySkillHints(task: TaskRecord): string[] {
  if (task.mode !== "full") return [];
  return [
    "Full task: run the ready self-review before --reviewed (`harnix skill harnix-plan --reference ready-review`).",
  ];
}

/** Paths on the CLI or skill surface are only proven by running the real thing, so name the exercise skill early. */
export function implementingSkillHints(task: TaskRecord): string[] {
  const surface = surfacePaths(task);
  if (surface.length === 0 || hasExerciseCheck(task)) return [];
  return [
    `relevantPaths touch the CLI or skill surface (${surface.slice(0, 3).join(", ")}): load \`harnix skill harnix-exercise --raw\` before the first product edit.`,
  ];
}

/** Editing files that already exist is where local conventions matter, so name the brownfield reference early. */
export function brownfieldSkillHints(existingPaths: readonly string[]): string[] {
  if (existingPaths.length === 0) return [];
  return [
    `relevantPaths already exist (${existingPaths.slice(0, 3).join(", ")}): load \`harnix skill harnix-implement --reference brownfield\` before editing them.`,
  ];
}

/** A standalone task gets a read-only review before finish; an epic member is reviewed once with its epic. */
export function finishingSkillHints(task: TaskRecord): string[] {
  if (task.epicId !== undefined) return [];
  return [
    "Before finishing a standalone task, review the diff read-only with `harnix skill harnix-review` (a cheap subagent collects candidate findings, you confirm and decide).",
  ];
}
