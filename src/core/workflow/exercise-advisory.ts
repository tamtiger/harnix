import type { TaskRecord } from "src/core/tasks/task.js";

/** Words and phrases (accent-folded, lower case) that mark a criterion as behavior a user or caller can observe. */
const OBSERVABLE =
  /\b(route|endpoint|http|https|api|ui|cli|browser|page|giao dien|man hinh|trinh duyet|trang web|dong lenh|lenh cli)\b/u;

/** The subset of observable words that mean a page or screen, where the packaged browser tools apply. */
const UI_CRITERION = /\b(ui|browser|page|giao dien|man hinh|trinh duyet|trang web)\b/u;

/** Repository paths that make up the CLI or skill surface: a change there is only proven by running the real thing. */
const SURFACE_PATHS = [/^src\/commands\//u, /^src\/cli[^/]*$/u, /^src\/skills\//u, /^bin\//u];

/** Files that render a page or screen, and the test or documentation paths that only describe one. */
const UI_FILE = /\.(?:tsx|jsx|vue|svelte|html|css|scss|cshtml|razor)$/iu;
const NOT_A_PAGE = /(?:^|\/)(?:test|tests|__tests__|e2e|docs)\/|\.tests?\/|\.(?:test|spec)\./iu;

const UI_TOOLS =
  " For a page, 'harnix tool with-server' plus 'harnix tool e2e-all' run it in a real browser (see 'harnix skill harnix-exercise --reference web').";

function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gu, "d").replace(/Đ/gu, "D").toLowerCase();
}

/** True when the criterion text describes behavior a user or caller can observe (route, screen, command). */
export function isObservableCriterion(text: string): boolean {
  return OBSERVABLE.test(fold(text));
}

/** A required check whose id has an `exercise` segment (`chk-exercise-api`) or whose description starts with the word. */
function isExerciseCheck(check: TaskRecord["validationPlan"][number]): boolean {
  if (!check.required) return false;
  const idSegments = fold(check.id).trim().split("-");
  return idSegments.includes("exercise") || /^exercise\b/u.test(fold(check.description ?? "").trim());
}

/** True when the task declares a required exercise check. */
export function hasExerciseCheck(task: Pick<TaskRecord, "validationPlan">): boolean {
  return task.validationPlan.some(isExerciseCheck);
}

/** The task's relevant paths that sit on the CLI or skill surface. */
export function surfacePaths(task: Pick<TaskRecord, "relevantPaths">): string[] {
  return task.relevantPaths.filter((path) => SURFACE_PATHS.some((pattern) => pattern.test(path)));
}

/**
 * Ready dry-run advisories (never a blocker). A criterion that describes behavior a caller can observe but is covered
 * by no required exercise check is probably only proven by unit tests; a task whose `relevantPaths` touch the CLI or
 * skill surface with no required exercise check at all has never run the changed command or skill for real.
 * A task that changes UI files with no such check is named once, only when neither of those already said it.
 * All are heuristics on text and paths; they add no field to the task record.
 */
export function exerciseAdvisories(task: TaskRecord): string[] {
  const exerciseChecks = task.validationPlan.filter(isExerciseCheck);
  const covered = new Set(exerciseChecks.flatMap((check) => check.criterionIds));
  const advisories: string[] = [];
  const uncoveredCriteria = task.acceptanceCriteria
    .filter((criterion) => criterion.status !== "waived")
    .filter((criterion) => isObservableCriterion(criterion.text) && !covered.has(criterion.id));
  if (uncoveredCriteria.length > 0) {
    const uncovered = uncoveredCriteria.map((criterion) => criterion.id);
    const uiHint = uncoveredCriteria.some((criterion) => UI_CRITERION.test(fold(criterion.text))) ? UI_TOOLS : "";
    advisories.push(
      `Criterion ${uncovered.join(", ")} describe observable behavior but no required check with an 'exercise' id segment or an 'exercise' description runs it for real; see 'harnix skill harnix-exercise'.${uiHint}`,
    );
  }
  const surface = surfacePaths(task);
  if (surface.length > 0 && exerciseChecks.length === 0) {
    advisories.push(
      `relevantPaths touch the CLI or skill surface (${surface.slice(0, 3).join(", ")}) but no required exercise check runs the built command or skill for real; see 'harnix skill harnix-exercise'.`,
    );
  }
  const pages = task.relevantPaths.filter((path) => UI_FILE.test(path) && !NOT_A_PAGE.test(path));
  if (pages.length > 0 && exerciseChecks.length === 0 && advisories.length === 0) {
    advisories.push(
      `relevantPaths touch UI files (${pages.slice(0, 3).join(", ")}) but no required exercise check runs the page for real; see 'harnix skill harnix-exercise'.${UI_TOOLS}`,
    );
  }
  return advisories;
}
