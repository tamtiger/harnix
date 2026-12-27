import { readFile } from "node:fs/promises";
import { relative } from "node:path";

import { finding, recordProblem, type DoctorFinding } from "src/core/doctor/findings.js";
import { epicIdPattern, validateEpic } from "src/core/epics/epic.js";
import { listEpicIds, locateEpicFile } from "src/core/epics/epic-location.js";
import type { TaskRecord } from "src/core/tasks/task.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

async function epicProblem(harnixRoot: string, id: string): Promise<{ path: string; reason: string } | undefined> {
  if (!epicIdPattern.test(id)) return { path: "epics", reason: "one file or folder name is not an epic ID" };
  let path = "epics";
  try {
    const location = await locateEpicFile(harnixRoot, id, "json");
    if (location === undefined) return undefined;
    path = relative(harnixRoot, location.path).replaceAll("\\", "/");
    validateEpic(JSON.parse(await readFile(location.path, "utf8")));
    return undefined;
  } catch (error: unknown) {
    return { path, reason: recordProblem(error, harnixRoot) };
  }
}

/**
 * Warns about an epic record that no command can read, and about a task whose `epicId` names no epic; both make the
 * task vanish from `harnix epic`. `tasks` holds live and archived records keyed by their folder below `.harnix`.
 */
export async function inspectEpicRecords(
  root: string,
  tasks: ReadonlyMap<string, TaskRecord>,
  findings: DoctorFinding[],
): Promise<void> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  let ids: string[];
  try {
    ids = await listEpicIds(harnixRoot, { scope: "all" });
  } catch (error: unknown) {
    const message = `The epic folder could not be listed: ${recordProblem(error, harnixRoot)}.`;
    findings.push(finding("epic-unreadable", "warning", "epics", message, false));
    return;
  }
  for (const id of ids) {
    const problem = await epicProblem(harnixRoot, id);
    if (problem === undefined) continue;
    const message = `The epic record is not usable: ${problem.reason}. Correct the file or restore it from Git.`;
    findings.push(finding("epic-unreadable", "warning", problem.path, message, false));
  }
  const known = new Set(ids);
  for (const [directory, task] of tasks) {
    if (!("epicId" in task) || task.epicId === undefined || known.has(task.epicId)) continue;
    const message = `The task belongs to epic ${task.epicId}, which does not exist; restore that epic folder from Git.`;
    findings.push(finding("task-epic-missing", "warning", `${directory}/task.json`, message, false));
  }
}
