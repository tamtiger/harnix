import { effectiveTimezone, readConfig, readProjectTimezone, type HarnixConfigV2 } from "src/core/config/config.js";
import { loadEpicRecord, renderEpicMarkdown } from "src/core/epics/epic.js";
import { countReviewableLearning } from "src/core/journal/learning-pending.js";
import { summarizeLearning, type LearningSummaryItem } from "src/core/journal/learning-summary.js";
import { createSourcePathsLoader } from "src/core/journal/learning-sources.js";
import { resolveActiveTask, type TaskRecord } from "src/core/tasks/task.js";
import { localDate, nowInstant } from "src/utils/clock.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/** Current time in the project's configured zone unless the caller injects one. */
export async function currentInstant(root: string, now: string | undefined): Promise<string> {
  return now ?? nowInstant(await readProjectTimezone(await resolveSafeHarnixPath(root)));
}

/** Journal file for an instant: partitioned by the local calendar date of the configured zone. */
export async function journalFilePath(
  root: string,
  config: Pick<HarnixConfigV2, "developer" | "timezone">,
  instant: string,
): Promise<string> {
  return resolveSafeHarnixPath(
    root,
    `workspace/${config.developer}/journal/${localDate(instant, effectiveTimezone(config))}.jsonl`,
  );
}

/** Redacted, bounded learning summary for agents; any read problem yields an empty list so it never blocks work. */
export async function projectLearningSummary(root: string, now: number): Promise<LearningSummaryItem[]> {
  try {
    const config = await readConfig(await resolveSafeHarnixPath(root, "config.yaml"));
    const harnixRoot = await resolveSafeHarnixPath(root);
    const active = await resolveActiveTask(harnixRoot).catch(() => undefined);
    return await summarizeLearning(await resolveSafeHarnixPath(root, `workspace/${config.developer}/journal`), now, {
      activePaths: active?.relevantPaths ?? [],
      sourcePaths: createSourcePathsLoader(harnixRoot),
    });
  } catch {
    return [];
  }
}

/** One line telling the agent to report candidates that wait for review; undefined when none or on any read problem. */
export async function projectLearningReviewHint(root: string, now: number): Promise<string | undefined> {
  try {
    const config = await readConfig(await resolveSafeHarnixPath(root, "config.yaml"));
    const waiting = await countReviewableLearning(
      await resolveSafeHarnixPath(root, `workspace/${config.developer}/journal`),
      now,
    );
    return waiting === 0
      ? undefined
      : `${waiting} learning candidate(s) wait for review: tell the user to run \`harnix learning --status candidate\`; never promote or reject without the user asking.`;
  } catch {
    return undefined;
  }
}

/**
 * `finishWorkflowTask`/`cancelWorkflowTask` persist the terminal record via
 * the low-level `saveTask`, not `saveWorkflowLocked`, so they never go
 * through the epic-refresh step that a normal `--save` triggers. Without
 * this, a task's epic entry would freeze at its last pre-terminal status.
 */
export async function refreshLinkedEpicMarkdown(root: string, task: TaskRecord): Promise<void> {
  if (task.schemaVersion === 1 || task.epicId === undefined) return;
  const epic = await loadEpicRecord(root, task.epicId);
  await renderEpicMarkdown(root, task.epicId, epic);
}
