import type { TaskRecord } from "src/core/tasks/task.js";

import { isReadOnlyCommand } from "./init-lint-check.js";

export interface StaticCommands {
  lint?: string | undefined;
  typecheck?: string | undefined;
}

const squash = (command: string): string => command.trim().replace(/\s+/gu, " ");

/**
 * Advisory (never a blocker) at ready/ready: the project has a read-only lint or typecheck command (`verify-plan`) that no
 * required check of the task runs. A static tool finds those defects without a model reading code, so the gap is named
 * once with the flag that closes it. A command that rewrites files is never suggested. It changes no result or record.
 */
export function staticCheckAdvisories(task: TaskRecord, commands: StaticCommands): string[] {
  const covered = task.validationPlan.filter((check) => check.required).map((check) => squash(check.command ?? ""));
  const missing = [commands.lint, commands.typecheck]
    .map((command) => command?.trim() ?? "")
    .filter((command) => command !== "" && isReadOnlyCommand(command))
    .filter((command) => !covered.some((text) => text.includes(squash(command))));
  if (missing.length === 0) return [];
  return [
    `No required check runs ${missing.map((command) => `\`${command}\``).join(" or ")}: a static tool finds these defects without a model; add it with --with-lint (lint) or --with-check "id=check-static;command=<cmd>;criteria=<ac-1>;input=<glob>;scope=full".`,
  ];
}
