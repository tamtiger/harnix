import { readableTask } from "src/core/tasks/archive.js";
import { listTaskIds } from "src/core/tasks/task-location.js";
import { mapWithLimit } from "src/utils/concurrency.js";
import { compareCodeUnits } from "src/utils/order.js";

import {
  completedAt,
  taskLeftovers,
  type LeftoverItem,
  type OpenTaskItem,
  type TaskLeftovers,
  type UnprovenItem,
} from "./classify.js";

export const MAX_SCANNED_TASKS = 5000;
const READ_CONCURRENCY = 16;
const DAY_MS = 86_400_000;

export interface CollectOptions {
  now: number;
  /** Only tasks completed in the last this many days; an unfinished task is always listed. */
  days?: number | undefined;
  maxTasks?: number | undefined;
}

export interface CollectedLeftovers {
  openTasks: OpenTaskItem[];
  owed: LeftoverItem[];
  maybeOwed: LeftoverItem[];
  unproven: UnprovenItem[];
  /** Risks of completed tasks that read as a worry, not as unfinished work. */
  otherRisks: number;
  scanned: number;
  /** Task folders whose record could not be read. */
  unreadable: string[];
  /** Older tasks left out because the project holds more than the scan limit. */
  unscanned: number;
}

const newestFirst = <T extends { ref: string; date: string }>(items: T[]): T[] =>
  items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || compareCodeUnits(a.ref, b.ref));

/** Reads every task, the archive included, and gathers what is still open. Writes nothing. */
export async function collectLeftovers(harnixRoot: string, options: CollectOptions): Promise<CollectedLeftovers> {
  const ids = (await listTaskIds(harnixRoot, { scope: "all" })).reverse();
  const selected = ids.slice(0, options.maxTasks ?? MAX_SCANNED_TASKS);
  const since = options.days === undefined ? Number.NEGATIVE_INFINITY : options.now - options.days * DAY_MS;
  const unreadable: string[] = [];
  const found = await mapWithLimit(selected, READ_CONCURRENCY, async (id): Promise<TaskLeftovers | undefined> => {
    const task = await readableTask(harnixRoot, id, false);
    if (task === undefined || task.id !== id) {
      unreadable.push(id);
      return undefined;
    }
    return task.status === "completed" && Date.parse(completedAt(task)) < since ? undefined : taskLeftovers(task);
  });
  const tasks = found.filter((item): item is TaskLeftovers => item !== undefined);
  return {
    openTasks: tasks
      .flatMap((task) => (task.open === undefined ? [] : [task.open]))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || compareCodeUnits(a.id, b.id)),
    owed: newestFirst(tasks.flatMap((task) => task.owed)),
    maybeOwed: newestFirst(tasks.flatMap((task) => task.maybeOwed)),
    unproven: newestFirst(tasks.flatMap((task) => task.unproven)),
    otherRisks: tasks.reduce((sum, task) => sum + task.otherRisks, 0),
    scanned: selected.length,
    unreadable: unreadable.sort(compareCodeUnits),
    unscanned: ids.length - selected.length,
  };
}
