import type { TaskRecord } from "src/core/tasks/task.js";
import { verificationRetryDisposition } from "./completion.js";

/** What a check at the limit allows; one text for every command that refuses it. */
export function retryStopAdvice(checkId: string): string {
  return `stop and report to the user. When the user's latest request says to go on, make one round of code changes (new input digest) and rerun; still red means stop and report again. "Go on" does not authorize a reset: only when the user explicitly says to reset, run harnix workflow --reset-breaker ${checkId} --reason "<why>"; a user-authorized other check is harnix workflow --replace-check ${checkId} <new-id> --reason "<why>".`;
}

/**
 * The convergence rule of Harnix: one automatic remediation round, then stop. Two consecutive failures of a check
 * therefore refuse any further pass or fail for it; the way on is a user-authorized replacement check.
 */
export function assertRetryAllowed(
  task: TaskRecord,
  checkId: string,
  now: number = Date.now(),
  currentDigest?: string,
): void {
  if (verificationRetryDisposition(task, checkId, now, currentDigest) !== "stop") return;
  throw new Error(`Check ${checkId} failed twice in a row; ${retryStopAdvice(checkId)}`);
}

/** Applies the breaker to every pass or fail a save appends, whichever transport produced it. */
export function assertNewEvidenceRetryAllowed(
  existing: TaskRecord | undefined,
  candidate: TaskRecord,
  now: number = Date.now(),
): void {
  if (existing === undefined || candidate.schemaVersion !== 3) return;
  const known = new Set(existing.evidence.map((evidence) => evidence.id));
  for (const evidence of candidate.evidence) {
    if (known.has(evidence.id) || evidence.checkId === undefined || evidence.result === "skipped") continue;
    assertRetryAllowed(existing, evidence.checkId, now, evidence.inputDigest);
  }
}
