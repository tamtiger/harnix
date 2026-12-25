import { TaskValidationError } from "src/core/tasks/task-validate-common.js";
import { isMissingPathError } from "src/utils/errno.js";

const REMEDY =
  "Run harnix doctor --fix to clear the active pointer; it never changes a task.json. Then harnix tasks lists the tasks to resume.";

/**
 * The active pointer names nothing usable: not a task ID, a task that is gone, or a record that is not valid. Only
 * these cases may be repaired by clearing the pointer; a file that could not be read (locked, no permission) is not one.
 */
export class ActivePointerError extends TaskValidationError {
  override name = "ActivePointerError";

  constructor(problem: string, options?: ErrorOptions) {
    super(`${problem} ${REMEDY}`, options);
  }
}

/**
 * Turns a failure to load the record the pointer names into an `ActivePointerError`, or returns it unchanged when it
 * says nothing about the pointer. `detail` keeps the validation reason; corrupt JSON never shows its content or path.
 */
export function activeRecordError(taskId: string, error: unknown, detail = false): unknown {
  if (isMissingPathError(error))
    return new ActivePointerError("Active task pointer references a missing task record.", { cause: error });
  const corrupt = error instanceof SyntaxError || (error instanceof Error && error.cause instanceof SyntaxError);
  if (!corrupt && !(error instanceof TaskValidationError)) return error;
  const reason = detail && !corrupt ? `: ${error.message}` : ".";
  return new ActivePointerError(`Active task record ${taskId} is invalid${reason}`, { cause: error });
}
