import type { ValidationCheckV3 } from "src/core/tasks/task.js";
import { equivalentCommand } from "./command-match.js";
import { coversSourceAndTest } from "./suite-gate.js";

/** Id of the check `--init` adds for the project test command. */
export const SUITE_CHECK_ID = "check-suite";

/**
 * True when a declared check already does the job of the default suite check: same command and directory, every criterion
 * covered, and inputs the suite gate accepts. Short of any of these the default stays, so the gate is never weaker.
 */
function replacesSuite(check: ValidationCheckV3, suite: ValidationCheckV3): boolean {
  return (
    suite.id === SUITE_CHECK_ID &&
    check.command !== undefined &&
    equivalentCommand(check.command, suite.command ?? "") &&
    check.cwd === suite.cwd &&
    suite.criterionIds.every((id) => check.criterionIds.includes(id)) &&
    coversSourceAndTest(check.inputs)
  );
}

/** Drops the default check when a declared one replaces it; that one is then the suite, so it runs with full scope. */
export function withoutDuplicateSuite(
  asked: readonly ValidationCheckV3[],
  fallback: ValidationCheckV3 | undefined,
): { declared: ValidationCheckV3[]; base: ValidationCheckV3 | undefined } {
  if (fallback === undefined || !asked.some((check) => replacesSuite(check, fallback)))
    return { declared: [...asked], base: fallback };
  const declared = asked.map((check) =>
    replacesSuite(check, fallback) ? { ...check, scope: "full" as const } : check,
  );
  return { declared, base: undefined };
}
