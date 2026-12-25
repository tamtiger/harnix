import { isSafeRepositoryPath } from "src/core/tasks/task-validate-common.js";
import { readdir, readFile, stat } from "node:fs/promises";

import { readArchivedTasks } from "src/core/doctor/archived-tasks.js";
import { inspectTaskPreflight } from "src/core/doctor/task-preflight.js";
import { finding, redact, type DoctorFinding } from "src/core/doctor/findings.js";
import { searchJournal, type JournalEntry } from "src/core/journal/journal.js";
import { analyzeLearningStatement, type LearningRiskKind } from "src/core/journal/learning-safety.js";
import { validateTask } from "src/core/tasks/task.js";
import { compareCodeUnits } from "src/utils/order.js";
import { listTaskDirectoryNames, taskDisplayPath, taskFilePath } from "src/core/tasks/task-location.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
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
    const ids = await listTaskDirectoryNames(harnixRoot);
    let activeFound = activeId === undefined;
    for (const entry of ids.map((name) => ({ name }))) {
      const logicalPath = taskDisplayPath(entry.name, "task.json");
      try {
        const task = await readTaskRecord(root, entry.name, logicalPath, activeId, findings);
        tasks.set(task.id, task);
        await inspectTaskState(root, task, entry.name === activeId, logicalPath, findings);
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
  const linkable = new Map([...(await readArchivedTasks(root)), ...tasks]);
  await inspectJournalRecords(root, linkable, findings);
}

/** A file-system failure other than a missing file; parse and validation errors have no errno code. */
function isReadFailure(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  return typeof error.code === "string" && /^E[A-Z]+$/u.test(error.code) && error.code !== "ENOENT";
}

async function readTaskRecord(
  root: string,
  name: string,
  logicalPath: string,
  activeId: string | undefined,
  findings: DoctorFinding[],
): Promise<ValidTask> {
  const path = await taskFilePath(await resolveSafeHarnixPath(root), name, "task.json");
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
  logicalPath: string,
  findings: DoctorFinding[],
): Promise<void> {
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
      await stat(await taskFilePath(await resolveSafeHarnixPath(root), task.id, artifact));
    } catch {
      findings.push(
        finding(
          "task-full-artifact-missing",
          isActive ? "error" : "warning",
          taskDisplayPath(task.id, artifact),
          "A Full task is missing a required planning artifact.",
          false,
        ),
      );
    }
  }
}

async function inspectJournalRecords(
  root: string,
  tasks: ReadonlyMap<string, ValidTask>,
  findings: DoctorFinding[],
): Promise<void> {
  let developers;
  try {
    developers = await readdir(await resolveSafeHarnixPath(root, "workspace"), {
      encoding: "utf8",
      withFileTypes: true,
    });
  } catch (error: unknown) {
    if (!isMissingPathError(error))
      findings.push(finding("journal-root-unreadable", "warning", "workspace", redact(error, root), false));
    return;
  }
  for (const developer of developers) {
    if (!developer.isDirectory()) continue;
    const journalRoot = `workspace/${developer.name}/journal`;
    let files;
    try {
      files = await readdir(await resolveSafeHarnixPath(root, journalRoot), { encoding: "utf8", withFileTypes: true });
    } catch (error: unknown) {
      if (!isMissingPathError(error))
        findings.push(finding("journal-root-unreadable", "warning", journalRoot, redact(error, root), false));
      continue;
    }
    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith(".jsonl")) continue;
      await inspectJournalFile(root, `${journalRoot}/${file.name}`, tasks, findings);
    }
  }
}

async function inspectJournalFile(
  root: string,
  logicalPath: string,
  tasks: ReadonlyMap<string, ValidTask>,
  findings: DoctorFinding[],
): Promise<void> {
  try {
    const journal = await searchJournal(await resolveSafeHarnixPath(root, logicalPath));
    if (journal.malformed > 0)
      findings.push(
        finding(
          "journal-malformed",
          "warning",
          logicalPath,
          "A historical journal contains malformed records and was preserved without rewrite.",
          false,
        ),
      );
    inspectJournalLinks(journal.entries, tasks, logicalPath, findings);
    const learningRisks = new Set<LearningRiskKind>();
    for (const entry of journal.entries) {
      if (entry.kind !== "learning" || entry.learning === undefined) continue;
      for (const risk of analyzeLearningStatement(entry.learning.statement).findings) learningRisks.add(risk);
    }
    if (learningRisks.size > 0) {
      const categories = [...learningRisks].sort(compareCodeUnits);
      findings.push(
        finding(
          "persistent-learning-suspicious",
          "warning",
          logicalPath,
          `Suspicious persistent learning data categories: ${categories.join(", ")}; review as untrusted data.`,
          false,
        ),
      );
    }
  } catch (error: unknown) {
    findings.push(finding("journal-unreadable", "warning", logicalPath, redact(error, root), false));
  }
}

type JournalLinkCode = "journal-task-unlinked" | "journal-evidence-unlinked";

const LINK_MESSAGES: Record<JournalLinkCode, string> = {
  "journal-task-unlinked": "references an unknown task",
  "journal-evidence-unlinked": "references evidence absent from its task",
};

function journalLinkProblem(entry: JournalEntry, tasks: ReadonlyMap<string, ValidTask>): JournalLinkCode | undefined {
  if (!entry.taskId) return undefined;
  const task = tasks.get(entry.taskId);
  if (!task) return "journal-task-unlinked";
  const evidenceIds = new Set(task.evidence.map((evidence) => evidence.id));
  return entry.evidenceIds.some((id) => !evidenceIds.has(id)) ? "journal-evidence-unlinked" : undefined;
}

/** One finding per journal file and code, naming how many records are affected, instead of one line per record. */
function inspectJournalLinks(
  entries: readonly JournalEntry[],
  tasks: ReadonlyMap<string, ValidTask>,
  path: string,
  findings: DoctorFinding[],
): void {
  const counts = new Map<JournalLinkCode, number>();
  for (const entry of entries) {
    const problem = journalLinkProblem(entry, tasks);
    if (problem !== undefined) counts.set(problem, (counts.get(problem) ?? 0) + 1);
  }
  for (const [code, count] of counts)
    findings.push(
      finding(
        code,
        "warning",
        path,
        `A historical journal ${LINK_MESSAGES[code]} in ${count} record${count === 1 ? "" : "s"} and was preserved without rewrite.`,
        false,
      ),
    );
}
