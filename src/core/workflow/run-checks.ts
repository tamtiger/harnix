import { resolveActiveTask } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";
import { inspectRequiredChecks } from "src/core/verification/check-report.js";
import { type CheckRunner } from "src/utils/check-runner.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { verificationRetryDisposition } from "./completion.js";
import { retryStopAdvice } from "./retry-guard.js";
import { splitCommand } from "./command-match.js";
import { orderChecks } from "./check-order.js";
import { runCheckWorkflow } from "./run-check.js";
import { authorizedRedBaseline } from "./suite-gate.js";
import { noActiveTaskError } from "src/core/workflow/no-active-task.js";

export interface RunChecksDependencies {
  runner?: CheckRunner | undefined;
  now?: string | undefined;
  monotonicNow?: (() => number) | undefined;
}

export interface RanCheck {
  id: string;
  result: "pass" | "fail";
  exitCode: number;
  /** A red run the user authorized as a baseline: the finish gate takes it, so the batch goes on. */
  accepted?: true;
  /** Milliseconds the check ran. */
  durationMs: number;
  /** Only a failing check carries its output, so a pass costs no tokens. */
  outputTail?: string;
  /** Where the whole cleaned output of a failing check was kept (`.harnix/tmp/check-logs/<id>.log`). */
  logPath?: string;
}

export interface RunChecksResult {
  ran: RanCheck[];
  remaining: string[];
}

/**
 * Runs every required check that is not currently passing, focused before full and, inside a scope, shortest passing
 * duration first (declaration order without durations; see `orderChecks`), each exactly like `--run-check` with its declared command and cwd, and stops at the first failure the user did not authorize as a baseline. Nothing runs
 * when any of them is at the circuit breaker or has no command to run.
 */
export async function runChecksWorkflow(
  root: string,
  dependencies: RunChecksDependencies = {},
): Promise<RunChecksResult> {
  const task = await resolveActiveTask(await resolveSafeHarnixPath(root));
  if (!task) throw noActiveTaskError("Workflow run-checks");
  if (task.schemaVersion !== 3) throw new Error("Workflow --run-checks requires a TaskRecord schema v3 task.");
  const pending = new Set(
    (await inspectRequiredChecks(root, await resolveSafeHarnixPath(root), task))
      .filter((inspection) => inspection.state !== "passed")
      .map((inspection) => inspection.id),
  );
  const todo = orderChecks(
    task.validationPlan.filter((check) => pending.has(check.id)),
    task.evidence,
  );
  for (const check of todo) {
    // Like --run-check: changed inputs (a new digest) reopen a check that failed twice in a row.
    const digest = (await computeInputDigest(root, task, check.id)).inputDigest;
    if (
      verificationRetryDisposition(
        task,
        check.id,
        dependencies.now ? Date.parse(dependencies.now) : Date.now(),
        digest,
      ) === "stop"
    )
      throw new Error(`Check ${check.id} failed twice in a row; nothing was run: ${retryStopAdvice(check.id)}`);
    if (check.command === undefined)
      throw new Error(`Check ${check.id} declares no command; nothing was run. Declare it with --set-check --command.`);
  }
  const ran: RanCheck[] = [];
  for (const [index, check] of todo.entries()) {
    const run = await runCheckWorkflow(root, check.id, splitCommand(check.command as string), {
      runner: dependencies.runner,
      now: dependencies.now,
      monotonicNow: dependencies.monotonicNow,
    });
    if (run.result === "pass") {
      ran.push({ id: check.id, result: "pass", exitCode: run.exitCode, durationMs: run.durationMs });
      continue;
    }
    const accepted = authorizedRedBaseline(run.task, check);
    ran.push({
      id: check.id,
      result: "fail",
      exitCode: run.exitCode,
      ...(accepted ? { accepted } : {}),
      durationMs: run.durationMs,
      outputTail: run.outputTail,
      ...(run.logPath === undefined ? {} : { logPath: run.logPath }),
    });
    if (accepted) continue;
    return { ran, remaining: todo.slice(index + 1).map((rest) => rest.id) };
  }
  return { ran, remaining: [] };
}
