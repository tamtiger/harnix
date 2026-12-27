import { Buffer } from "node:buffer";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";

import { resolveSafeProjectPath } from "src/utils/paths.js";
import { ActivePointerError, activeRecordError } from "./active-pointer.js";
import { setActiveTask, TaskValidationError, validateTask, type TaskRecord } from "./task.js";
import { listTaskIds, taskFilePath } from "src/core/tasks/task-location.js";
import { unknownIdError } from "src/utils/suggest.js";
import { isMissingPathError } from "src/utils/errno.js";

const MAX_TASK_RECORD_BYTES = 1_048_576;
const taskIdPattern = /^\d{8}-\d{6}-[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const terminalStatuses = new Set<TaskRecord["status"]>(["completed", "cancelled"]);

export type TaskResumeOutcome = "would-resume" | "resumed" | "already-active";

export interface TaskResumeResultV1 {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly scope: "project";
  readonly dryRun: boolean;
  readonly outcome: TaskResumeOutcome;
  readonly task: Pick<TaskRecord, "id" | "mode" | "status" | "checkpoint">;
  readonly warnings?: string[];
  readonly nextAction: {
    readonly code: "inspect-active-task";
    readonly message: "Run harnix status to inspect the selected task.";
  };
}

export interface TaskResumeDependencies {
  loadCandidate(harnixRoot: string, taskId: string): Promise<TaskRecord>;
  loadActive(harnixRoot: string): Promise<TaskRecord | null>;
  activate(harnixRoot: string, taskId: string): Promise<void>;
  fileExists?: (path: string) => Promise<boolean>;
}

const TEST_FILE_SOURCE =
  /(?:^|[\s"'])([\w./\\-]+\.(?:test|spec)\.[a-z0-9]+|[\w./\\-]*test_[\w-]+\.py|[\w./\\-]*[\w-]+_test\.py)(?:[\s"']|$)/u
    .source;

/** A fresh global regex per scan: a shared `g` regex keeps `lastIndex` between calls and skips later matches. */
function testFilesIn(text: string): string[] {
  return [...text.matchAll(new RegExp(TEST_FILE_SOURCE, "giu"))].flatMap((match) =>
    match[1] ? [match[1].trim()] : [],
  );
}

async function sanityCheckTestFiles(
  candidate: TaskRecord,
  fileExists: (path: string) => Promise<boolean>,
): Promise<string[]> {
  const warnings: string[] = [];
  for (const check of candidate.validationPlan) {
    const candidates = new Set<string>();
    if (check.command) {
      for (const testPath of testFilesIn(check.command)) candidates.add(testPath);
    }
    if ("inputs" in check && Array.isArray(check.inputs)) {
      for (const input of check.inputs) {
        if (!input.includes("*") && input !== "@task-contract" && testFilesIn(input).length > 0) {
          candidates.add(input.trim());
        }
      }
    }
    for (const testPath of candidates) {
      try {
        const exists = await fileExists(testPath);
        if (!exists) {
          warnings.push(
            `Check '${check.id}' references missing test file '${testPath}'. It may have been deleted or renamed by a prior task; review before ready.`,
          );
        }
      } catch {
        // file existence check failed
      }
    }
  }
  return warnings;
}

const defaultDependencies: TaskResumeDependencies = {
  loadCandidate: loadBoundedTask,
  loadActive: loadBoundedActiveTask,
  activate: setActiveTask,
};

async function loadAndValidateCandidate(
  dependencies: TaskResumeDependencies,
  harnixRoot: string,
  taskId: string,
): Promise<TaskRecord> {
  let candidate: TaskRecord;
  try {
    candidate = validateTask(await dependencies.loadCandidate(harnixRoot, taskId));
  } catch (error: unknown) {
    throw await candidateError(harnixRoot, taskId, error);
  }
  if (candidate.id !== taskId) throw idMismatchError(taskId);
  if (terminalStatuses.has(candidate.status)) throw new Error("Resume requires an unfinished task.");
  return candidate;
}

class TaskIdMismatchError extends TaskValidationError {}

function idMismatchError(taskId: string): Error {
  return new Error(
    `Resume refused: the folder of ${taskId} holds a task.json that names another task ID.\nGợi ý: khôi phục thư mục task đó từ Git; harnix doctor nêu đường dẫn và cả hai ID.`,
  );
}

/** Says which of the three things went wrong, since each needs a different repair; corrupt JSON never shows its content. */
async function candidateError(harnixRoot: string, taskId: string, error: unknown): Promise<Error> {
  if (isMissingPathError(error)) {
    const known = await newestTaskIds(harnixRoot);
    if (known.includes(taskId))
      return new Error(`The folder of ${taskId} has no task.json.\nGợi ý: khôi phục file đó từ Git.`);
    return unknownIdError(`No task found with ID '${taskId}'.`, "task", taskId, known);
  }
  if (error instanceof TaskIdMismatchError) return idMismatchError(taskId);
  if (!(error instanceof SyntaxError) && !(error instanceof TaskValidationError))
    return new Error(
      `The task.json of ${taskId} could not be read.\nGợi ý: kiểm quyền đọc file, rồi chạy harnix doctor.`,
    );
  const reason =
    error instanceof SyntaxError ? "it is not valid JSON" : error.message.split("\n")[0]!.replace(/\.$/u, "");
  return new Error(
    `The task.json of ${taskId} is invalid: ${reason}.\nGợi ý: khôi phục file đó từ Git; harnix doctor nêu đường dẫn.`,
  );
}

async function newestTaskIds(harnixRoot: string): Promise<string[]> {
  return (await listTaskIds(harnixRoot).catch(() => [])).reverse();
}

/** Names the repair for a broken pointer; anything else (a locked file, no permission) goes to the diagnosis. */
export function activeStateError(error: unknown): Error {
  return error instanceof ActivePointerError
    ? error
    : new Error("Active task state is unavailable; run harnix doctor.", { cause: error });
}

/** A finished task that is still active is an interrupted `--finish` or `--cancel`: repeating that command completes it. */
export function assertActiveUnfinished(active: TaskRecord | null): void {
  if (active === null || !terminalStatuses.has(active.status)) return;
  const command = active.status === "completed" ? "--finish" : '--cancel --reason "<why>"';
  throw new Error(
    `Active task is ${active.status} but still active; run harnix workflow ${command} to complete that step.`,
  );
}

async function loadAndValidateActive(
  dependencies: TaskResumeDependencies,
  harnixRoot: string,
  candidateId: string,
  force: boolean,
): Promise<TaskRecord | null> {
  let active: TaskRecord | null;
  try {
    const loaded = await dependencies.loadActive(harnixRoot);
    active = loaded === null ? null : validateTask(loaded);
  } catch (error: unknown) {
    throw activeStateError(error);
  }
  assertActiveUnfinished(active);
  if (active !== null && active.id !== candidateId && !force) {
    throw new Error("Resume cannot replace another active task.");
  }
  return active;
}

export async function resumeTask(
  harnixRoot: string,
  taskId: string,
  dryRun: boolean,
  dependencies: TaskResumeDependencies = defaultDependencies,
  force = false,
): Promise<TaskResumeResultV1> {
  if (!taskIdPattern.test(taskId)) throw new Error("Resume task ID is invalid.");

  const candidate = await loadAndValidateCandidate(dependencies, harnixRoot, taskId);
  const active = await loadAndValidateActive(dependencies, harnixRoot, candidate.id, force);

  let outcome: TaskResumeOutcome;
  if (active !== null && active.id === candidate.id) outcome = "already-active";
  else if (dryRun) outcome = "would-resume";
  else {
    try {
      await dependencies.activate(harnixRoot, candidate.id);
    } catch {
      throw new Error("Resume could not activate the task.");
    }
    outcome = "resumed";
  }

  const fileExists =
    dependencies.fileExists ??
    (async (relPath: string) => {
      try {
        const projectRoot = resolve(harnixRoot, "..");
        const full = await resolveSafeProjectPath(projectRoot, relPath);
        const s = await stat(full);
        return s.isFile();
      } catch {
        return false;
      }
    });

  const warnings = await sanityCheckTestFiles(candidate, fileExists);

  return {
    generator: "harnix",
    schemaVersion: 1,
    scope: "project",
    dryRun,
    outcome,
    task: { id: candidate.id, mode: candidate.mode, status: candidate.status, checkpoint: candidate.checkpoint },
    ...(warnings.length > 0 ? { warnings } : {}),
    nextAction: { code: "inspect-active-task", message: "Run harnix status to inspect the selected task." },
  };
}

/** The trimmed text of the pointer; empty when there is no pointer. */
export async function readActivePointer(harnixRoot: string): Promise<string> {
  const pointerPath = await resolveSafeProjectPath(harnixRoot, "tasks/.active");
  try {
    return (await readFile(pointerPath, "utf8")).trim();
  } catch (error: unknown) {
    if (isMissingPathError(error)) return "";
    throw error;
  }
}

export async function loadBoundedActiveTask(harnixRoot: string): Promise<TaskRecord | null> {
  const taskId = await readActivePointer(harnixRoot);
  if (taskId.length === 0) return null;
  if (!taskIdPattern.test(taskId)) throw new ActivePointerError("Active task pointer is not a task ID.");
  try {
    return await loadBoundedTask(harnixRoot, taskId);
  } catch (error: unknown) {
    throw activeRecordError(taskId, error);
  }
}

async function loadBoundedTask(harnixRoot: string, taskId: string): Promise<TaskRecord> {
  if (!taskIdPattern.test(taskId)) throw new Error("Task ID is invalid.");
  const path = await taskFilePath(harnixRoot, taskId, "task.json");
  if ((await stat(path)).size > MAX_TASK_RECORD_BYTES) throw new TaskValidationError("Task record is oversized.");
  const source = await readFile(path, "utf8");
  if (Buffer.byteLength(source, "utf8") > MAX_TASK_RECORD_BYTES)
    throw new TaskValidationError("Task record is oversized.");
  const task = validateTask(JSON.parse(source) as unknown);
  if (task.id !== taskId) throw new TaskIdMismatchError("Task directory and record IDs differ.");
  return task;
}
