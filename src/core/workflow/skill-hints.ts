import type { TaskRecord } from "src/core/tasks/task.js";

import { hasExerciseCheck, surfacePaths } from "./exercise-advisory.js";
import { needsSequentialThinking } from "./technique-hint.js";
import { matchTechniques } from "./technique-triggers.js";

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

/**
 * Editing files that already exist is where local conventions matter, so name the brownfield reference early; with no
 * declared path nothing can be checked, so the pointer is conditional.
 */
export function brownfieldSkillHints(existingPaths: readonly string[], declaredPaths: readonly string[]): string[] {
  const load = "load `harnix skill harnix-implement --reference brownfield`";
  if (declaredPaths.length === 0)
    return [`relevantPaths is empty: if you edit files that already exist, ${load} before editing them.`];
  if (existingPaths.length === 0) return [];
  return [`relevantPaths already exist (${existingPaths.slice(0, 3).join(", ")}): ${load} before editing them.`];
}

/** Technique skills that match the task, named at ready where criteria and paths are known (preflight reads less). */
export function techniqueSkillHints(task: TaskRecord): string[] {
  const criteria = task.acceptanceCriteria.map((criterion) => criterion.text);
  const text = [task.title, task.goal, ...criteria, ...task.relevantPaths].join(" ");
  // Running the real thing has its own advisory at ready.
  const skills = new Set(matchTechniques(text).filter((skill) => skill !== "harnix-exercise"));
  if (needsSequentialThinking(task)) skills.add("harnix-sequential-thinking");
  return techniqueLine([...skills]);
}

/** Printed right after `--init`: agents run preflight before the task exists, so its suggestions come too late. */
export function initSkillHints(task: Pick<TaskRecord, "title" | "goal">): string[] {
  return techniqueLine(matchTechniques(`${task.title} ${task.goal}`));
}

function techniqueLine(skills: readonly string[]): string[] {
  if (skills.length === 0) return [];
  const loads = skills.map((skill) => `\`harnix skill ${skill} --raw\``).join(", ");
  return [`This task matches technique skills: load ${loads} before implementing.`];
}

/**
 * A standalone Full task gets a read-only review before finish; an epic member is reviewed once with its epic, and a
 * Lite task is reviewed by its own verification. Said on
 * entering implementing, because a batch run can verify and finish in one command.
 */
export function reviewSkillHints(task: TaskRecord): string[] {
  if (task.epicId !== undefined || task.mode !== "full") return [];
  return [
    "Before finishing a standalone Full task, review the diff read-only with `harnix skill harnix-review` (a cheap subagent collects candidate findings, you confirm and decide).",
  ];
}
