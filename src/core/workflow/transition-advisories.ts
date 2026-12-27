import { stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

import { collectEpicMembers } from "src/core/epics/members.js";
import type { TaskRecord } from "src/core/tasks/task.js";
import { buildVerifyPlan } from "src/core/stack/verify-plan.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

import { diffSizeAdvisories, precommitAdvisories } from "./diff-size-advisory.js";
import { epicMergeAdvisories } from "./epic-merge-advisory.js";
import { evidenceModeAdvisories } from "./evidence-mode-advisory.js";
import { earlyEditAdvisories, staleDraftAdvisories } from "./git-advisories.js";
import { inputMatchAdvisories } from "./input-match-advisory.js";
import type { SecretScanGitRunner } from "./secret-scan-changes.js";
import { projectRulesAdvisories } from "./project-rules-advisory.js";
import { staticCheckAdvisories } from "./static-check-advisory.js";
import { vagueCriteriaAdvisories } from "./vague-criteria-advisory.js";
import {
  brownfieldSkillHints,
  implementingSkillHints,
  readySkillHints,
  reviewSkillHints,
  techniqueSkillHints,
} from "./skill-hints.js";

/** The task's `relevantPaths` that already exist under the repository (a path inside it, never outside). */
async function existingRelevantPaths(root: string, task: TaskRecord): Promise<string[]> {
  const found: string[] = [];
  for (const path of task.relevantPaths ?? []) {
    if (isAbsolute(path) || path.split(/[\\/]/u).includes("..")) continue;
    const base = (path.split(/[*?[{]/u)[0] ?? "").replace(/\/+$/u, "");
    if (base === "") continue;
    if (
      await stat(join(root, base)).then(
        () => true,
        () => false,
      )
    )
      found.push(path);
  }
  return found;
}

/** The merge advisory for an epic member entering ready/ready, or nothing for a task outside an epic. */
async function epicMergeTransitionAdvisories(root: string, task: TaskRecord): Promise<string[]> {
  if (task.epicId === undefined) return [];
  const harnixRoot = await resolveSafeHarnixPath(root);
  return epicMergeAdvisories(await collectEpicMembers(harnixRoot, task.epicId));
}

/** The static-check advisory from the project's detected lint and typecheck commands; silent when they cannot be read. */
async function staticCheckTransitionAdvisories(root: string, task: TaskRecord): Promise<string[]> {
  try {
    return staticCheckAdvisories(task, (await buildVerifyPlan(root)).commands);
  } catch {
    return [];
  }
}

/**
 * The advisories a transition target carries: ready/ready (early edits, stale draft, vague criteria, missing static check, project rules no check runs), in_progress/implementing
 * (early edits, review and brownfield pointers) and verifying/finishing (an oversized diff, a code-only or partial run
 * without a risk, the pre-commit tool). A dry run lists them in `advisories`; a
 * real transition prints them as `notice:` lines on stderr. They never change `valid`, the exit code or the task.
 */
export async function transitionAdvisories(
  root: string,
  task: TaskRecord,
  status: string,
  checkpoint: string,
  now: string,
  git?: SecretScanGitRunner,
): Promise<string[]> {
  if (status === "ready" && checkpoint === "ready") {
    return [
      ...(await earlyEditAdvisories(root, task, git)),
      ...(await staleDraftAdvisories(root, task, now, git)),
      ...(await epicMergeTransitionAdvisories(root, task)),
      ...vagueCriteriaAdvisories(task),
      ...(await inputMatchAdvisories(root, task)),
      ...(await staticCheckTransitionAdvisories(root, task)),
      ...(await projectRulesAdvisories(root, task)),
      ...readySkillHints(task),
      ...techniqueSkillHints(task),
    ];
  }
  if (status === "in_progress" && checkpoint === "implementing")
    return [
      ...(await earlyEditAdvisories(root, task, git)),
      ...implementingSkillHints(task),
      ...brownfieldSkillHints(await existingRelevantPaths(root, task), task.relevantPaths),
      ...reviewSkillHints(task),
    ];
  if (status === "verifying" && checkpoint === "finishing")
    return [
      ...(await diffSizeAdvisories(root, git)),
      ...evidenceModeAdvisories(task),
      ...(await precommitAdvisories(root, git)),
    ];
  return [];
}
