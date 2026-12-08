import type { TaskRecordV3 } from "src/core/tasks/task.js";
import { laterTimestamp } from "src/core/tasks/workflow-helpers.js";
import { activeV3, noteNothingChanged } from "./plan-edit.js";
import { saveWorkflow } from "./save.js";
import { currentInstant } from "./support.js";

/**
 * `--set-mode`: raises the task (the active one, or `--task <id>`) from Lite to Full while it is still in planning,
 * so an epic member created as Lite does not have to be created again. The mode is part of the frozen contract, so it
 * is refused after planning (that needs a replan), and a Full task is never lowered, as `--save` already refuses.
 * `prd.md` and `plan.md` of the raised task come from `--scaffold-docs`.
 */
export async function setModeWorkflow(root: string, mode: string, injectedNow?: string): Promise<TaskRecordV3> {
  if (mode !== "lite" && mode !== "full") throw new Error("workflow --set-mode must be lite or full.");
  const now = await currentInstant(root, injectedNow);
  const task = await activeV3(root);
  if (task.status !== "planning")
    throw new Error(
      `workflow --set-mode works only while the task is in planning (${task.id} is ${task.status}); to change the mode afterwards use checkpoint replan with --reason and the guarded replan save.`,
    );
  if (task.mode === mode) {
    noteNothingChanged(`the mode of ${task.id}`);
    return task;
  }
  if (task.mode === "full")
    throw new Error(`A Full task cannot be lowered to Lite (${task.id}); create a new Lite task.`);
  return (await saveWorkflow(root, {
    task: { ...task, mode, updatedAt: laterTimestamp(task.updatedAt, now) },
  })) as TaskRecordV3;
}
