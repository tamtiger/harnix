import { describe, expect, it } from "vitest";

import { ActivePointerError, activeRecordError } from "src/core/tasks/active-pointer.js";
import { TaskValidationError } from "src/core/tasks/task.js";

const errno = (code: string): Error => Object.assign(new Error(`${code}: C:/private/task.json`), { code });

describe("activeRecordError", () => {
  it("names doctor --fix for a missing, corrupt or invalid record and never shows a path", () => {
    const corrupt = new TaskValidationError("corrupt JSON: C:/private/task.json", { cause: new SyntaxError("SECRET") });
    for (const error of [errno("ENOENT"), corrupt, new SyntaxError("SECRET"), new TaskValidationError("bad field")]) {
      const result = activeRecordError("20260101-000000-x", error, true) as Error;
      expect(result).toBeInstanceOf(ActivePointerError);
      expect(result.message).toContain("harnix doctor --fix");
      expect(result.message).not.toMatch(/private|SECRET/u);
    }
    expect(
      (activeRecordError("20260101-000000-x", new TaskValidationError("bad field"), true) as Error).message,
    ).toContain("bad field");
    expect(
      (activeRecordError("20260101-000000-x", new TaskValidationError("bad field")) as Error).message,
    ).not.toContain("bad field");
  });

  it("returns a file-system failure unchanged, because the pointer may be good", () => {
    for (const code of ["EACCES", "EPERM", "EBUSY"]) {
      const error = errno(code);
      expect(activeRecordError("20260101-000000-x", error)).toBe(error);
    }
  });
});
