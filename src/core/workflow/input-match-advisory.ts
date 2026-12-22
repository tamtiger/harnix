import type { TaskRecord } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";

/**
 * A required check whose input matches no file only fails at `--run-check`, after the obligations froze; say it at
 * ready. Any other digest problem is left to the gates that own it.
 */
export async function inputMatchAdvisories(root: string, task: TaskRecord): Promise<string[]> {
  if (task.schemaVersion !== 3) return [];
  const found: string[] = [];
  for (const check of task.validationPlan.filter((candidate) => candidate.required)) {
    try {
      await computeInputDigest(root, task, check.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("matched no files")) found.push(`${message.split("\n")[0]!} Fix it before ready.`);
    }
  }
  return found;
}
