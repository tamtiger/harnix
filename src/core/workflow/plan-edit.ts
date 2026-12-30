import { type TaskRecordV3, type ValidationCheckV3 } from "src/core/tasks/task.js";
import { unknownIdError } from "src/utils/suggest.js";
import { laterTimestamp, semanticJsonEqual } from "src/core/tasks/workflow-helpers.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { assertSinglePaths } from "./path-list.js";
import { noteDeclaredChecks } from "./check-declaration-notice.js";
import { assertValidCheckInputs, validateCheckInputs } from "./check-input-validator.js";
import { notePlanMissingCriteria } from "./plan-criterion-notice.js";
import { assertBreakerNotBypassed } from "./check-config-edit.js";
import { checkFlagIssues, setCheckExample } from "./check-flag-issues.js";
import { obligationsChanged } from "./obligations.js";
import { flagIssueError } from "./flag-issues.js";
import { declareCriterionChecks, uncoveredCriterionMessage } from "./criterion-checks.js";
import type { InitCheckSpec } from "./init-spec.js";
import { saveWorkflow } from "./save.js";
import { resolveEditableTask } from "./target-task.js";
import { currentInstant } from "./support.js";
import { noActiveTaskError } from "src/core/workflow/no-active-task.js";

const REASON_MIN = 10;
const REASON_MAX = 1000;

export interface CheckEdit {
  id: string;
  description?: string | undefined;
  command?: string | undefined;
  cwd?: string | undefined;
  scope?: string | undefined;
  required?: boolean | undefined;
  criteria?: readonly string[] | undefined;
  inputs?: readonly string[] | undefined;
}

export interface PlanEditOptions {
  reason?: string | undefined;
}

export const sortedUnique = (values: readonly string[]): string[] => [...new Set(values)].sort(compareCodeUnits);

export async function activeV3(root: string): Promise<TaskRecordV3> {
  const task = await resolveEditableTask(await resolveSafeHarnixPath(root));
  if (!task) throw noActiveTaskError("Workflow plan edit");
  if (task.schemaVersion !== 3)
    throw new Error("Workflow plan edit requires a TaskRecord schema v3 task; run --migrate first.");
  return task;
}

/** An edit that leaves every obligation as it was is answered with this on stderr instead of an error or a replan. */
export function noteNothingChanged(what: string): void {
  process.stderr.write(`notice: nothing changed; ${what} already has that value, so the task was left as it is.
`);
}

function sameObligations(left: TaskRecordV3, right: TaskRecordV3): boolean {
  return semanticJsonEqual(
    { criteria: left.acceptanceCriteria, checks: left.validationPlan },
    { criteria: right.acceptanceCriteria, checks: right.validationPlan },
  );
}

const FROZEN_HINT = /contractRevision|freeze/iu;

function revisionReason(options: PlanEditOptions): string | undefined {
  const reason = options.reason?.trim();
  if (reason === undefined || reason === "") return undefined;
  if (reason.length < REASON_MIN || reason.length > REASON_MAX)
    throw new Error(`--reason must be ${REASON_MIN}-${REASON_MAX} characters.`);
  return reason;
}

/**
 * Saves an obligation edit. A draft still in planning is an ordinary save; once
 * obligations are frozen (past planning, or a migrated legacy task) it becomes
 * the single guarded replan save (checkpoint replan plus contractRevision), so a
 * caller never builds that envelope by hand and only supplies --reason.
 */
export async function saveObligationEdit(
  root: string,
  task: TaskRecordV3,
  edited: TaskRecordV3,
  options: PlanEditOptions,
  now: string,
): Promise<TaskRecordV3> {
  if (sameObligations(task, edited)) {
    noteNothingChanged("the obligation");
    return task;
  }
  const updatedAt = laterTimestamp(task.updatedAt, now);
  // Only the cwd or description of checks that never passed differ: not a contract change, so a plain save.
  if (task.status !== "planning" && !obligationsChanged(task, edited)) {
    await assertBreakerNotBypassed(root, task, edited);
    return (await saveWorkflow(root, { task: { ...edited, updatedAt } })) as TaskRecordV3;
  }
  const reason = revisionReason(options);
  const revise = async (contractReason: string): Promise<TaskRecordV3> => {
    const revised = (await saveWorkflow(root, {
      task: { ...edited, checkpoint: "replan", updatedAt },
      contractRevision: { reason: contractReason },
    })) as TaskRecordV3;
    // Every recorded pass is immutable through a revision, so verification resumes rather than replaying ready.
    if (task.status !== "verifying") return revised;
    const resumed = { ...revised, checkpoint: "verifying" as const, updatedAt: laterTimestamp(updatedAt, now) };
    return (await saveWorkflow(root, { task: resumed })) as TaskRecordV3;
  };
  if (task.status !== "planning") {
    if (reason === undefined)
      throw new Error(
        `--reason (${REASON_MIN}-${REASON_MAX} characters) is required to revise obligations after planning.`,
      );
    return revise(reason);
  }
  try {
    return (await saveWorkflow(root, { task: { ...edited, updatedAt } })) as TaskRecordV3;
  } catch (error: unknown) {
    if (!(error instanceof Error) || !FROZEN_HINT.test(error.message)) throw error;
    if (reason === undefined)
      throw new Error(
        `${error.message} Provide --reason (${REASON_MIN}-${REASON_MAX} characters) to revise frozen obligations.`,
      );
    return revise(reason);
  }
}

export function resolveScope(existing: ValidationCheckV3 | undefined, edit: CheckEdit): ValidationCheckV3["scope"] {
  const scope = edit.scope ?? existing?.scope;
  if (scope === undefined) throw new Error("--scope is required for a new check.");
  if (scope !== "focused" && scope !== "full") throw new Error("--scope must be focused or full.");
  return scope;
}

export function resolveDescription(existing: ValidationCheckV3 | undefined, edit: CheckEdit): string {
  const description = edit.description ?? existing?.description;
  if (description === undefined || description.trim() === "")
    throw new Error("--description is required for a new check.");
  return description;
}

function mergeCheck(existing: ValidationCheckV3 | undefined, edit: CheckEdit): ValidationCheckV3 {
  const issues = checkFlagIssues(existing, edit);
  if (issues.length > 0) throw flagIssueError("workflow --set-check", issues, setCheckExample(edit.id));
  const scope = resolveScope(existing, edit);
  const description = resolveDescription(existing, edit);
  const required = edit.required ?? existing?.required ?? true;
  const criterionIds = sortedUnique(edit.criteria ?? existing?.criterionIds ?? []);
  const inputs = sortedUnique(edit.inputs ?? existing?.inputs ?? []);
  const command = edit.command ?? existing?.command;
  const cwd = edit.cwd ?? existing?.cwd;
  return {
    id: edit.id,
    description,
    ...(command === undefined ? {} : { command }),
    ...(cwd === undefined ? {} : { cwd }),
    scope,
    required,
    criterionIds,
    inputs,
  };
}

export async function setCheckWorkflow(
  root: string,
  edit: CheckEdit,
  options: PlanEditOptions = {},
  injectedNow?: string,
): Promise<TaskRecordV3> {
  const now = await currentInstant(root, injectedNow);
  const task = await activeV3(root);
  const existing = task.validationPlan.find((check) => check.id === edit.id);
  const merged = mergeCheck(existing, edit);
  if (merged.inputs && merged.inputs.length > 0 && task.checkpoint !== "planning") {
    const inputValidation = await validateCheckInputs(root, merged.inputs);
    assertValidCheckInputs(edit.id, inputValidation.emptyInputs);
  }
  const validationPlan =
    existing === undefined
      ? [...task.validationPlan, merged]
      : task.validationPlan.map((check) => (check.id === edit.id ? merged : check));
  const saved = await saveObligationEdit(root, task, { ...task, validationPlan }, options, now);
  if (edit.inputs !== undefined || edit.command !== undefined)
    await noteDeclaredChecks(root, [
      { ...merged, inputs: edit.inputs === undefined ? [] : merged.inputs, command: edit.command },
    ]);
  return saved;
}

export async function addCriterionWorkflow(
  root: string,
  input: { id: string; text: string; checks: readonly string[]; newChecks?: readonly InitCheckSpec[] | undefined },
  options: PlanEditOptions = {},
  injectedNow?: string,
): Promise<TaskRecordV3> {
  const now = await currentInstant(root, injectedNow);
  const task = await activeV3(root);
  const text = input.text.trim();
  if (text === "") throw new Error("--text must not be empty.");
  const present = task.acceptanceCriteria.find((criterion) => criterion.id === input.id);
  if (present !== undefined) {
    const covered = input.checks.every((id) =>
      task.validationPlan.find((check) => check.id === id)?.criterionIds.includes(input.id),
    );
    if (present.text === text && input.checks.length > 0 && covered) {
      noteNothingChanged(`criterion ${input.id}`);
      return task;
    }
    throw new Error(`Acceptance criterion ${input.id} already exists.`);
  }
  if (input.checks.length > 0 && (input.newChecks ?? []).length > 0)
    throw new Error("workflow --add-criterion takes --check or --with-check, not both; nothing was saved.");
  const declared = declareCriterionChecks(task, input.id, input.newChecks ?? []);
  if (input.checks.length === 0 && declared.length === 0)
    throw new Error(
      uncoveredCriterionMessage(
        input.id,
        task.validationPlan.map(({ id }) => id),
      ),
    );
  for (const checkId of input.checks)
    if (!task.validationPlan.some((check) => check.id === checkId))
      throw unknownIdError(
        `Workflow check ${checkId} is not declared.`,
        "check",
        checkId,
        task.validationPlan.map((check) => check.id),
      );
  const covered = task.validationPlan.map((check) =>
    input.checks.includes(check.id)
      ? { ...check, criterionIds: sortedUnique([...check.criterionIds, input.id]) }
      : check,
  );
  const validationPlan = [...covered, ...declared];
  if (task.checkpoint !== "planning")
    for (const check of declared)
      assertValidCheckInputs(check.id, (await validateCheckInputs(root, check.inputs)).emptyInputs);
  const acceptanceCriteria = [
    ...task.acceptanceCriteria,
    { id: input.id, text, status: "pending" as const, evidenceIds: [] },
  ];
  const saved = await saveObligationEdit(root, task, { ...task, acceptanceCriteria, validationPlan }, options, now);
  await noteDeclaredChecks(root, declared);
  await notePlanMissingCriteria(root, saved, [input.id]);
  return saved;
}

export async function setPathsWorkflow(
  root: string,
  input: { paths?: readonly string[] | undefined; specs?: readonly string[] | undefined },
  injectedNow?: string,
): Promise<TaskRecordV3> {
  if (input.paths === undefined && input.specs === undefined)
    throw new Error("workflow --set-paths requires --relevant-path and/or --relevant-spec.");
  assertSinglePaths("--relevant-path", input.paths ?? []);
  assertSinglePaths("--relevant-spec", input.specs ?? []);
  return await editReviewData(root, injectedNow, (task) => ({
    relevantPaths: input.paths === undefined ? task.relevantPaths : sortedUnique(input.paths),
    relevantSpecs: input.specs === undefined ? task.relevantSpecs : sortedUnique(input.specs),
  }));
}

const SEVERITIES = ["low", "medium", "high"] as const;

function requireText(value: string, flag: string): string {
  const text = value.trim();
  if (text === "") throw new Error(`${flag} must not be empty.`);
  return text;
}

/**
 * Review data (outside the contract hash), so no reason and no replan at any unfinished stage: reads the active
 * task, applies `change` to it and saves with a later `updatedAt`. `change` runs after the task is loaded, so an
 * invalid argument is reported after a missing active task, as every setter always did.
 */
async function editReviewData(
  root: string,
  injectedNow: string | undefined,
  change: (task: TaskRecordV3) => Partial<TaskRecordV3>,
): Promise<TaskRecordV3> {
  const now = await currentInstant(root, injectedNow);
  const task = await activeV3(root);
  const changes = change(task);
  return (await saveWorkflow(root, {
    task: { ...task, ...changes, updatedAt: laterTimestamp(task.updatedAt, now) },
  })) as TaskRecordV3;
}

export async function addDecisionWorkflow(
  root: string,
  input: { id: string; text: string; rationale: string },
  injectedNow?: string,
): Promise<TaskRecordV3> {
  return await editReviewData(root, injectedNow, (task) => {
    const text = requireText(input.text, "--text");
    const rationale = requireText(input.rationale, "--rationale");
    const decisions = task.decisions ?? [];
    if (decisions.some((decision) => decision.id === input.id)) throw new Error(`Decision ${input.id} already exists.`);
    return { decisions: [...decisions, { id: input.id, text, rationale }] };
  });
}

export async function addRiskWorkflow(
  root: string,
  input: { id: string; text: string; severity?: string | undefined; mitigation?: string | undefined },
  injectedNow?: string,
): Promise<TaskRecordV3> {
  return await editReviewData(root, injectedNow, (task) => {
    const mitigation = input.mitigation?.trim();
    const described = requireText(input.text, "--text");
    // A risk has only id, text and severity (schema v3), so the mitigation travels inside the text.
    const text = mitigation === undefined || mitigation === "" ? described : `${described} (Mitigation: ${mitigation})`;
    const severity = input.severity ?? "low";
    if (!SEVERITIES.includes(severity as (typeof SEVERITIES)[number]))
      throw new Error("--severity must be low, medium or high.");
    const risks = task.residualRisks ?? [];
    if (risks.some((risk) => risk.id === input.id)) throw new Error(`Residual risk ${input.id} already exists.`);
    return { residualRisks: [...risks, { id: input.id, text, severity: severity as (typeof SEVERITIES)[number] }] };
  });
}

export async function setTitleWorkflow(root: string, title: string, injectedNow?: string): Promise<TaskRecordV3> {
  const text = requireText(title, "--title");
  return await editReviewData(root, injectedNow, () => ({ title: text }));
}

export async function setGoalWorkflow(root: string, goal: string, injectedNow?: string): Promise<TaskRecordV3> {
  const text = requireText(goal, "--goal");
  return await editReviewData(root, injectedNow, () => ({ goal: text }));
}
