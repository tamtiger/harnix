import { isSafeRepositoryPath } from "src/core/tasks/task-validate-common.js";
import { readFile, stat } from "node:fs/promises";

import { readArchivedTasks } from "src/core/doctor/archived-tasks.js";
import { inspectTaskPreflight } from "src/core/doctor/task-preflight.js";
import { inspectJournalRecords } from "src/core/doctor/project-journal.js";
import { inspectEpicRecords } from "src/core/doctor/project-epics.js";
import { errnoCode, finding, redact, type DoctorFinding } from "src/core/doctor/findings.js";
import { validateTask } from "src/core/tasks/task.js";
import { listTaskDirectories } from "src/core/tasks/task-location.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";
import { isMissingPathError } from "src/utils/errno.js";

type ValidTask = ReturnType<typeof validateTask>;

export async function inspectTaskRecords(
  root: string,
  findings: DoctorFinding[],
  packagePaths: readonly string[] = [],
): Promise<void> {
  const activePath = await resolveSafeHarnixPath(root, "tasks/.active");
  let activeId: string | undefined;
  try {
    const value = (await readFile(activePath, "utf8")).trim();
    if (value.length > 0) activeId = value;
  } catch (error: unknown) {
    if (!isMissingPathError(error))
      findings.push(finding("active-pointer-unreadable", "error", "tasks/.active", redact(error, root), false));
  }

  const tasks = new Map<string, ValidTask>();
  try {
    const harnixRoot = await resolveSafeHarnixPath(root);
    let activeFound = activeId === undefined;
    for (const entry of await listTaskDirectories(harnixRoot)) {
      const logicalPath = `${entry.directory}/task.json`;
      try {
        const task = await readTaskRecord(root, entry.name, logicalPath, activeId, findings);
        tasks.set(entry.directory, task);
        if (task.id !== entry.name)
          findings.push(
            finding(
              "task-id-mismatch",
              "warning",
              logicalPath,
              `The record names task ${task.id}, but its folder is ${entry.name}, so no command can open it; make both names equal.`,
              false,
            ),
          );
        await inspectTaskState(root, task, entry.name === activeId, entry.directory, findings);
        if (entry.name === activeId && task.id === entry.name) activeFound = true;
      } catch (error: unknown) {
        const active = entry.name === activeId;
        if (isReadFailure(error)) {
          // The record could not be read at all (permissions, a directory in its place): that is not an invalid record,
          // and the pointer to it may be good.
          if (active) activeFound = true;
          findings.push(
            finding(
              "task-unreadable",
              "warning",
              logicalPath,
              `The task record could not be read: ${redact(error, root)}`,
              false,
            ),
          );
          continue;
        }
        findings.push(
          finding(
            active ? "task-invalid-active" : "task-invalid-historical",
            active ? "error" : "warning",
            logicalPath,
            active
              ? "The active task record is invalid and continuation must fail closed; doctor --fix clears the active pointer and keeps the record."
              : "A historical task record is invalid and was preserved without rewrite.",
            active,
          ),
        );
      }
    }
    if (!activeFound)
      findings.push(
        finding(
          "active-pointer-missing-task",
          "error",
          "tasks/.active",
          "The active pointer does not identify a readable task record; run doctor --fix to clear it.",
          true,
        ),
      );
  } catch (error: unknown) {
    if (!isMissingPathError(error))
      findings.push(finding("task-root-unreadable", "error", "tasks", redact(error, root), false));
  }
  await inspectTaskPreflight(root, tasks, packagePaths, findings);
  const archived = await readArchivedTasks(root);
  for (const { directory, reason } of archived.unreadable)
    findings.push(
      finding(
        "archived-task-unreadable",
        "warning",
        `${directory}/task.json`,
        `Other commands skip this archived record: ${reason}. It was preserved without rewrite; restore it from Git if it is still needed.`,
        false,
      ),
    );
  const stored = new Map([...archived.tasks, ...tasks]);
  await inspectEpicRecords(root, stored, findings);
  const linkable = new Map([...stored.values()].map((task) => [task.id, task]));
  await inspectJournalRecords(root, linkable, findings);
}

/** A file-system failure other than a missing file; parse and validation errors have no errno code. */
function isReadFailure(error: unknown): boolean {
  const code = errnoCode(error);
  return code !== undefined && code !== "ENOENT";
}

async function readTaskRecord(
  root: string,
  name: string,
  logicalPath: string,
  activeId: string | undefined,
  findings: DoctorFinding[],
): Promise<ValidTask> {
  const path = await resolveSafeProjectPath(await resolveSafeHarnixPath(root), logicalPath);
  const source = JSON.parse(await readFile(path, "utf8")) as unknown;
  try {
    return validateTask(source);
  } catch (error: unknown) {
    if (name === activeId) throw error;
    const task = validateTask(source, { allowUnsafeCompletedEvidenceArtifacts: true });
    if (
      task.status !== "completed" ||
      !task.evidence.some((evidence) =>
        evidence.artifactPaths.some((artifactPath) => !isSafeRepositoryPath(artifactPath)),
      )
    )
      throw error;
    findings.push(
      finding(
        "task-evidence-artifact-unsafe",
        "warning",
        logicalPath,
        "A completed historical task references an unsafe or expired artifact path and was preserved without rewrite.",
        false,
      ),
    );
    return task;
  }
}

async function inspectTaskState(
  root: string,
  task: ValidTask,
  isActive: boolean,
  directory: string,
  findings: DoctorFinding[],
): Promise<void> {
  const logicalPath = `${directory}/task.json`;
  const terminal = task.status === "completed" || task.status === "cancelled";
  if (task.schemaVersion === 1) {
    findings.push(
      finding(
        "legacy-task-schema",
        terminal ? "info" : "warning",
        logicalPath,
        "TaskRecord schema v1 is preserved; migrate an unfinished task explicitly only from a replan checkpoint.",
        false,
      ),
    );
  }
  if (isActive) {
    if (task.status === "completed")
      findings.push(
        finding(
          "task-active-completed",
          "error",
          logicalPath,
          "The active pointer references a completed task and must be repaired before continuation.",
          false,
        ),
      );
    if (task.status === "cancelled")
      findings.push(
        finding(
          "task-active-cancelled",
          "error",
          logicalPath,
          "The active pointer references a cancelled task with incomplete cancellation persistence; run cancellation recovery before continuation.",
          false,
        ),
      );
  }
  if (task.mode !== "full") return;
  for (const artifact of ["prd.md", "plan.md"]) {
    try {
      await stat(await resolveSafeProjectPath(await resolveSafeHarnixPath(root), `${directory}/${artifact}`));
    } catch {
      findings.push(
        finding(
          "task-full-artifact-missing",
          isActive ? "error" : "warning",
          `${directory}/${artifact}`,
          "A Full task is missing a required planning artifact.",
          false,
        ),
      );
    }
  }
}
