import { observationTokens } from "src/core/journal/learning-similarity.js";
import { listTaskIds, taskFilePath } from "src/core/tasks/task-location.js";
import { loadTask } from "src/core/tasks/task-store.js";
import { mapWithLimit } from "src/utils/concurrency.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/** A task created more than this long ago is not part of a fresh cluster. */
export const TASK_CLUSTER_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Other unfinished tasks needed before a cluster notice appears. */
export const TASK_CLUSTER_MIN_OTHERS = 2;
/** Shared title keywords needed for two tasks to read as the same cluster. */
export const TASK_CLUSTER_MIN_SHARED_KEYWORDS = 2;

const MAX_SCANNED_TASKS = 200;
const MAX_NOTICE_TASKS = 5;
const READ_CONCURRENCY = 16;

export interface RecentTask {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  epicId?: string;
}

function sharedKeywords(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  let shared = 0;
  for (const token of left) if (right.has(token)) shared += 1;
  return shared;
}

/** Other unfinished, non-epic tasks created in the window whose title shares enough keywords, newest first. */
export function findTaskCluster(title: string, now: string, tasks: readonly RecentTask[]): RecentTask[] {
  const nowMs = Date.parse(now);
  const from = nowMs - TASK_CLUSTER_WINDOW_MS;
  const tokens = observationTokens(title);
  return tasks
    .filter((task) => {
      if (task.epicId !== undefined) return false;
      if (task.status === "completed" || task.status === "cancelled") return false;
      const created = Date.parse(task.createdAt);
      if (!Number.isFinite(created) || created < from || created > nowMs) return false;
      return sharedKeywords(tokens, observationTokens(task.title)) >= TASK_CLUSTER_MIN_SHARED_KEYWORDS;
    })
    .sort((left, right) => compareCodeUnits(right.id, left.id));
}

/** The live tasks compared with a new title; a record that cannot be read is skipped. */
export async function loadTaskCluster(root: string, title: string, now: string): Promise<RecentTask[]> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  const ids = (await listTaskIds(harnixRoot, { scope: "live" }))
    .sort((left, right) => compareCodeUnits(right, left))
    .slice(0, MAX_SCANNED_TASKS);
  const loaded = await mapWithLimit<string, RecentTask | undefined>(ids, READ_CONCURRENCY, async (id) => {
    try {
      const task = await loadTask(await taskFilePath(harnixRoot, id, "task.json"));
      return {
        id,
        title: task.title,
        status: task.status,
        createdAt: task.createdAt,
        ...(task.schemaVersion === 1 || task.epicId === undefined ? {} : { epicId: task.epicId }),
      };
    } catch {
      return undefined;
    }
  });
  return findTaskCluster(
    title,
    now,
    loaded.filter((task): task is RecentTask => task !== undefined),
  );
}

/** One stderr notice naming the cluster and the better shape, or undefined when there are fewer than two tasks. */
export function taskClusterNotice(cluster: readonly RecentTask[]): string | undefined {
  if (cluster.length < TASK_CLUSTER_MIN_OTHERS) return undefined;
  const lines = cluster.slice(0, MAX_NOTICE_TASKS).map((task) => `  ${task.id} (${task.status}): ${task.title}`);
  return `notice: task cluster detected; ${cluster.length} other unfinished tasks created in the last 24 hours share keywords with this title. Consider one Full task with several criteria or an epic instead of separate tasks.\n${lines.join("\n")}\n`;
}
