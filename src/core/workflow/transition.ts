import { resolveActiveTask, type TaskRecord } from "src/core/tasks/task.js";
import { transitions } from "src/core/tasks/task-schema.js";
import { assertLegalTransition, laterTimestamp } from "src/core/tasks/workflow-helpers.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { inspectReadyConditions, projectRootOf } from "./ready.js";
import { suiteGateProblem } from "./suite-gate.js";
import { transitionAdvisories } from "./transition-advisories.js";
import { planChecklistProblem } from "./plan-checklist.js";
import { READY_REVIEW_CHECKLIST, reviewRequiredMessage, riskNotice } from "./ready-review.js";
import { saveWorkflow } from "./save.js";
import { currentInstant } from "./support.js";
import { resolveEditableTask } from "./target-task.js";
import { invalidStatusError } from "src/core/workflow/transition-hints.js";
import { noActiveTaskError } from "src/core/workflow/no-active-task.js";

export interface DryRunTransitionResult {
  generator: "harnix";
  schemaVersion: 1;
  dryRun: true;
  valid: boolean;
  target: { status: string; checkpoint: string };
  task: { id: string; status: string; checkpoint: string };
  issues: string[];
  /** Not enforced by the transition; worth fixing before the contract freezes. */
  advisories: string[];
  unbaselinedChecks?: string[];
  /** Present for a Full task checked for ready (the ready-review to run before --reviewed), for a ready target with issues, or with --checklist. */
  reviewChecklist?: string[];
}

export interface TransitionOptions {
  /** The caller attests that the ready-review was run; a Full task cannot enter ready/ready without it. */
  reviewed?: boolean;
  /** Dry run only: also print `reviewChecklist` for a target that would not print it by default. */
  checklist?: boolean;
  reason?: string | undefined;
  note?: string | undefined;
}

export function transitionWorkflow(
  root: string,
  status: string,
  checkpoint: string,
  injectedNow: string | undefined,
  dryRun: true,
  options?: TransitionOptions,
): Promise<DryRunTransitionResult>;
export function transitionWorkflow(
  root: string,
  status: string,
  checkpoint: string,
  injectedNow?: string,
  dryRun?: false,
  options?: TransitionOptions,
): Promise<TaskRecord>;
export function transitionWorkflow(
  root: string,
  status: string,
  checkpoint: string,
  injectedNow?: string,
  dryRun?: boolean,
  options?: TransitionOptions,
): Promise<TaskRecord | DryRunTransitionResult>;
export async function transitionWorkflow(
  root: string,
  status: string,
  checkpoint: string,
  injectedNow?: string,
  dryRun?: boolean,
  options: TransitionOptions = {},
): Promise<TaskRecord | DryRunTransitionResult> {
  const now = await currentInstant(root, injectedNow);
  if (status === "cancelled") throw new Error("Workflow cancellation must use workflow --cancel.");
  const harnixRoot = await resolveSafeHarnixPath(root);
  const task = dryRun === true ? await resolveEditableTask(harnixRoot) : await resolveActiveTask(harnixRoot);
  if (!task) throw noActiveTaskError("Workflow transition");
  if (!Object.hasOwn(transitions, status)) throw invalidStatusError(status);

  if (dryRun === true) {
    return handleDryRunTransition(harnixRoot, task, status, checkpoint, options.checklist === true, now);
  }

  const entersReady = status === "ready" && checkpoint === "ready";
  if (entersReady && task.mode === "full" && task.checkpoint !== "ready" && options.reviewed !== true) {
    const found = await inspectReadyConditions(harnixRoot, task);
    throw new Error(reviewRequiredMessage(found.issues, found.advisories));
  }

  if (status === "verifying") {
    const checklist = await planChecklistProblem(harnixRoot, task);
    if (checklist !== undefined) {
      if (checkpoint === "verifying") throw new Error(`Cannot enter verifying: ${checklist.message}`);
      process.stderr.write(`warning: ${checklist.message}\n`);
    }
  }

  for (const notice of await transitionAdvisories(projectRootOf(harnixRoot), task, status, checkpoint, now)) {
    process.stderr.write(`notice: ${notice}\n`);
  }

  const base: TaskRecord = { ...task };
  if (base.status === "blocked") delete base.blocker;
  const saved = await saveWorkflow(root, {
    task: { ...base, status, checkpoint, updatedAt: laterTimestamp(task.updatedAt, now) } as TaskRecord,
  });
  // A replan returns to a plan the user has already been shown with these answers.
  if (entersReady && task.mode === "full" && task.checkpoint !== "replan")
    process.stderr.write(`notice: ${riskNotice()}\n`);
  return saved;
}

async function handleDryRunTransition(
  harnixRoot: string,
  task: TaskRecord,
  status: string,
  checkpoint: string,
  checklist: boolean,
  now: string,
): Promise<DryRunTransitionResult> {
  const issues: string[] = [];
  let advisories: string[] = [];
  let unbaselinedChecks: string[] | undefined;
  const entersReady = status === "ready" && checkpoint === "ready";

  try {
    assertLegalTransition(task, {
      ...task,
      status: status as TaskRecord["status"],
      checkpoint: checkpoint as TaskRecord["checkpoint"],
    });
  } catch (error: unknown) {
    issues.push(error instanceof Error ? error.message : String(error));
  }

  if (status === "ready") {
    const readyInspection = await inspectReadyConditions(harnixRoot, task, undefined, task.checkpoint !== "ready");
    issues.push(...readyInspection.issues);
    advisories = readyInspection.advisories;
    if (readyInspection.unbaselined.length > 0) {
      unbaselinedChecks = readyInspection.unbaselined;
    }
  }

  advisories.push(...(await transitionAdvisories(projectRootOf(harnixRoot), task, status, checkpoint, now)));

  if (status !== "ready") {
    const finishing = checkpoint === "finishing" || status === "completed";
    const problem = await suiteGateProblem(projectRootOf(harnixRoot), task, finishing);
    if (problem !== undefined) advisories.push(`Suite gate: ${problem}`);
  }

  if (status === "verifying") {
    const problem = await planChecklistProblem(harnixRoot, task);
    if (problem !== undefined) {
      if (checkpoint === "verifying") issues.push(`Cannot enter verifying: ${problem.message}`);
      else advisories.push(problem.message);
    }
  }

  return {
    generator: "harnix",
    schemaVersion: 1,
    dryRun: true,
    valid: issues.length === 0,
    target: { status, checkpoint },
    task: { id: task.id, status: task.status, checkpoint: task.checkpoint },
    issues,
    advisories,
    ...(unbaselinedChecks ? { unbaselinedChecks } : {}),
    ...(checklist || (entersReady && (task.mode === "full" || issues.length > 0))
      ? { reviewChecklist: [...READY_REVIEW_CHECKLIST] }
      : {}),
  };
}
