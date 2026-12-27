import { readFile } from "node:fs/promises";

import { recordProblem } from "src/core/doctor/findings.js";
import { validateTask } from "src/core/tasks/task.js";
import { listTaskIds, taskStorePath } from "src/core/tasks/task-location.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";

type ValidTask = ReturnType<typeof validateTask>;

export interface ArchivedTasks {
  /** Usable records keyed by their folder below `.harnix`. */
  readonly tasks: Map<string, ValidTask>;
  /** Records the other commands (`harnix leftovers`, `harnix archive`) skip, with a short reason. */
  readonly unreadable: { readonly directory: string; readonly reason: string }[];
}

/**
 * Task records of the read-only `_archive` store; nothing is ever written. A completed record with an unsafe evidence
 * path is in both lists: a journal may still point at it, while the strict readers skip it.
 */
export async function readArchivedTasks(root: string): Promise<ArchivedTasks> {
  const found: ArchivedTasks = { tasks: new Map(), unreadable: [] };
  const harnixRoot = await resolveSafeHarnixPath(root);
  let ids: string[];
  try {
    ids = await listTaskIds(harnixRoot, { scope: "archive" });
  } catch {
    return found;
  }
  for (const id of ids) {
    const directory = taskStorePath(id, "archive");
    try {
      const path = await resolveSafeProjectPath(harnixRoot, `${directory}/task.json`);
      const source = JSON.parse(await readFile(path, "utf8")) as unknown;
      found.tasks.set(directory, validateTask(source, { allowUnsafeCompletedEvidenceArtifacts: true }));
      if (validateTask(source).id !== id) found.unreadable.push({ directory, reason: "it names another task ID" });
    } catch (error: unknown) {
      found.unreadable.push({ directory, reason: recordProblem(error, harnixRoot) });
    }
  }
  return found;
}
