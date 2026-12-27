import {
  briefTask,
  authorizedRedBaseline,
  prepareChecksBatch,
  type RunCheckResult,
  type RunChecksResult,
} from "src/commands/internal-workflow.js";

/** Whether this red run is one the finish gate takes, because the user authorized the baseline of its check. */
function isAuthorizedRed(run: RunCheckResult): boolean {
  if (run.result !== "fail") return false;
  const id = run.task.evidence.find((entry) => entry.id === run.evidenceId)?.checkId;
  const check = run.task.validationPlan.find((entry) => entry.id === id);
  return check !== undefined && authorizedRedBaseline(run.task, check);
}

/** What `--run-check` prints: the brief task line, the outcome, and for a failure its short tail and the log path. */
export function presentRun(run: RunCheckResult): unknown {
  return {
    ...briefTask(run.task, run.evidenceId),
    result: run.result,
    exitCode: run.exitCode,
    ...(isAuthorizedRed(run) ? { accepted: true } : {}),
    ...(run.result === "fail" ? { outputTail: run.outputTail } : {}),
    ...(run.logPath === undefined ? {} : { logPath: run.logPath }),
  };
}

/** True when `--run-checks` is the first step of a longer finish batch (criterion, transition, finish after it). */
export const isChecksBatch = (actions: readonly string[]): boolean => actions[0] === "runChecks" && actions.length > 1;

/** Before the first check of a batch: an implementing task moves to verifying, a task that has not started is refused. */
export async function prepareBatch(root: string, actions: readonly string[]): Promise<void> {
  if (isChecksBatch(actions)) await prepareChecksBatch(root);
}

/** Whether the printed outcome holds a red check that no user authorized: the command then exits 1, like any failure. */
export function isRed(outcome: unknown): boolean {
  if (typeof outcome !== "object" || outcome === null) return false;
  const runs = "ran" in outcome ? (outcome as RunChecksResult).ran : [outcome as { result?: string; accepted?: true }];
  return runs.some((run) => run.result === "fail" && run.accepted !== true);
}

/**
 * What to print when a failing check stops a finish batch (the report of the checks plus the steps that were not
 * taken), or undefined to carry on with the next step.
 */
export function stoppedBatch(action: string, actions: readonly string[], result: unknown): unknown {
  if (action !== "runChecks" || !isChecksBatch(actions)) return undefined;
  const report = result as RunChecksResult;
  if (!isRed(report)) return undefined;
  return { ...report, skipped: actions.slice(1) };
}
