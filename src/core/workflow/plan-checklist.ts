import { readFile } from "node:fs/promises";

import type { TaskRecord } from "src/core/tasks/task.js";
import { taskFilePath } from "src/core/tasks/task-location.js";
import { planHasChecklistItem } from "src/core/tasks/workflow-helpers.js";

export interface PlanChecklistProblem {
  /** `missing`: a Full plan lost every item, so nothing can show that the approved work was done. */
  readonly kind: "unticked" | "missing";
  readonly message: string;
}

const UNTICKED: PlanChecklistProblem = {
  kind: "unticked",
  message:
    'plan.md checklist is not 100% completed. Tick remaining items using "harnix workflow --tick <item>" or "--tick all".',
};
const MISSING: PlanChecklistProblem = {
  kind: "missing",
  message:
    "plan.md of this Full task has no checklist item left, so nothing shows that the approved work was done. Restore the approved items in plan.md as '- [x] ...' when done or '- [ ] ...' when not.",
};

/** What is wrong with the checklist of `plan.md`, or undefined; a Lite task needs no plan. */
export async function planChecklistProblem(
  harnixRoot: string,
  task: Pick<TaskRecord, "id" | "mode">,
): Promise<PlanChecklistProblem | undefined> {
  const plan = await readFile(await taskFilePath(harnixRoot, task.id, "plan.md"), "utf8").catch(() => "");
  if (/^\s*[-*]\s*\[\s\]/mu.test(plan)) return UNTICKED;
  return task.mode === "full" && !planHasChecklistItem(plan) ? MISSING : undefined;
}
