import type { TaskRecord } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";
import { compareCodeUnits } from "src/utils/order.js";
import { verificationRetryDisposition } from "./completion.js";

/**
 * Required checks that failed twice in a row and whose inputs have not changed since, sorted by id: the same answer
 * `--run-check` gives. Inputs are read only for a check already at the limit, so preflight stays fast; when they cannot
 * be read the check stays at the limit.
 */
export async function checksAtRetryLimit(root: string, task: TaskRecord, now: number): Promise<string[]> {
  const stopped: string[] = [];
  for (const check of task.validationPlan) {
    if (!check.required || verificationRetryDisposition(task, check.id, now) !== "stop") continue;
    const digest = await currentDigest(root, task, check.id);
    if (verificationRetryDisposition(task, check.id, now, digest) === "stop") stopped.push(check.id);
  }
  return stopped.sort(compareCodeUnits);
}

async function currentDigest(root: string, task: TaskRecord, checkId: string): Promise<string | undefined> {
  if (task.schemaVersion !== 3) return undefined;
  try {
    return (await computeInputDigest(root, task, checkId)).inputDigest;
  } catch {
    return undefined;
  }
}

/** Said by preflight exactly when the retry limit is why `nextStage` is `stop`. */
export const RETRY_HINT =
  'Dừng và báo người dùng: check trong retryLimitReached đã đỏ hai lần liên tiếp. Chỉ khi yêu cầu mới nhất của người dùng nói làm tiếp thì mới sửa mã và chạy lại một vòng; vẫn đỏ thì dừng và báo. "Làm tiếp" không phải là cho phép reset: --reset-breaker chỉ dùng khi người dùng nói rõ là reset.';
