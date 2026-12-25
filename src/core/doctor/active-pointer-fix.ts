import { ActivePointerError } from "src/core/tasks/active-pointer.js";
import { clearActiveTask } from "src/core/tasks/task.js";
import { locateTask } from "src/core/tasks/task-location.js";
import { loadBoundedActiveTask, readActivePointer } from "src/core/tasks/task-resume.js";
import { withWorkflowLock } from "src/core/workflow/workflow-lock.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/**
 * `doctor --fix` for a pointer that names no usable task: empties `.active` and touches no task record. It runs under
 * the workflow lock and clears only the value it judged, so a pointer another process just wrote stays. A record that
 * could not be read (locked, no permission) throws instead: that pointer may be good.
 */
export async function clearBrokenActivePointer(root: string): Promise<number> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  if (!(await pointsNowhere(harnixRoot))) return 0;
  return withWorkflowLock(harnixRoot, async () => {
    const pointer = await readActivePointer(harnixRoot);
    if (!(await pointsNowhere(harnixRoot))) return 0;
    await clearActiveTask(harnixRoot, pointer);
    return 1;
  });
}

async function pointsNowhere(harnixRoot: string): Promise<boolean> {
  try {
    const task = await loadBoundedActiveTask(harnixRoot);
    // An archived task is read-only storage: the pointer has nothing left to continue there.
    return task !== null && (await locateTask(harnixRoot, task.id))?.kind === "archive";
  } catch (error: unknown) {
    if (error instanceof ActivePointerError) return true;
    throw error;
  }
}
