import { monthBucket, listTaskIds, taskFilePath } from "src/core/tasks/task-location.js";
import { loadTask, type TaskRecord } from "src/core/tasks/task.js";
import { mapWithLimit } from "src/utils/concurrency.js";

/** One required check a member declares: the command and the package directory it runs in. */
export interface EpicMemberRequiredCheck {
  command: string;
  cwd?: string;
  /** `full` for the suite check every task carries, which says nothing about whether members could be merged. */
  scope?: string;
}

export interface EpicMember {
  id: string;
  status: string;
  mode: string;
  title: string;
  goal: string;
  acceptanceCriteriaCount: number;
  requiredChecks: EpicMemberRequiredCheck[];
  /** Only a member read from its record has these; the epic page shows them. */
  criteria?: readonly { readonly text: string; readonly status: string }[];
  updatedAt?: string;
}

function requiredChecksOf(task: TaskRecord): EpicMemberRequiredCheck[] {
  const checks: EpicMemberRequiredCheck[] = [];
  for (const check of task.validationPlan) {
    if (!check.required || check.command === undefined) continue;
    checks.push({
      command: check.command,
      ...(check.cwd === undefined ? {} : { cwd: check.cwd }),
      ...(check.scope === undefined ? {} : { scope: check.scope }),
    });
  }
  return checks;
}

export interface EpicMemberOptions {
  /** Task loader; injected so a test can count reads. */
  load?: (path: string) => Promise<TaskRecord>;
}

const READ_CONCURRENCY = 16;

/**
 * Members of every given epic from one scan of the live and archived stores. A member's ID is never earlier than its
 * epic's, so the scan starts at the earliest epic month (no bound when an epic ID has no date prefix).
 */
export async function collectEpicMembersByEpic(
  harnixRoot: string,
  epicIds: readonly string[],
  options: EpicMemberOptions = {},
): Promise<Map<string, EpicMember[]>> {
  const grouped = new Map<string, EpicMember[]>(epicIds.map((epicId) => [epicId, []]));
  const months = epicIds.map((epicId) => monthBucket(epicId));
  const fromMonth = months.includes(undefined) ? undefined : (months as string[]).sort()[0];
  let ids: string[];
  try {
    ids = await listTaskIds(harnixRoot, { scope: "all", ...(fromMonth === undefined ? {} : { fromMonth }) });
  } catch {
    return grouped;
  }
  const load = options.load ?? loadTask;
  const members = await mapWithLimit(ids, READ_CONCURRENCY, async (id) => {
    try {
      const task = await load(await taskFilePath(harnixRoot, id, "task.json"));
      if (task.schemaVersion === 1 || task.epicId === undefined || !grouped.has(task.epicId)) return undefined;
      const member: EpicMember = {
        id,
        status: task.status,
        mode: task.mode,
        title: task.title,
        goal: task.goal,
        acceptanceCriteriaCount: task.acceptanceCriteria.length,
        requiredChecks: requiredChecksOf(task),
        criteria: task.acceptanceCriteria.map(({ text, status }) => ({ text, status })),
        updatedAt: task.updatedAt,
      };
      return { epicId: task.epicId, member };
    } catch {
      return undefined; // Skip tasks that cannot be loaded.
    }
  });
  for (const entry of members) if (entry !== undefined) grouped.get(entry.epicId)?.push(entry.member);
  return grouped;
}

/**
 * Members of epics asked for one by one, for a search that usually stops at the first epic: that epic is scanned alone
 * (only its own months), the next question scans all the others together, and no task file is read twice.
 */
export function lazyEpicMembers(
  harnixRoot: string,
  epicIds: readonly string[],
  options: EpicMemberOptions = {},
): (epicId: string) => Promise<EpicMember[]> {
  const load = options.load ?? loadTask;
  const tasks = new Map<string, Promise<TaskRecord>>();
  const loadOnce = (path: string): Promise<TaskRecord> => {
    const pending = tasks.get(path) ?? load(path);
    tasks.set(path, pending);
    return pending;
  };
  const known = new Map<string, EpicMember[]>();
  return async (epicId) => {
    if (!known.has(epicId)) {
      const wanted = known.size === 0 ? [epicId] : epicIds.filter((id) => !known.has(id));
      const members = await collectEpicMembersByEpic(harnixRoot, wanted, { load: loadOnce });
      for (const [id, own] of members) known.set(id, own);
    }
    return known.get(epicId) ?? [];
  };
}

/** Tasks (schema v2+) that carry this epicId, live or archived, ordered by task ID; unreadable records are skipped. */
export async function collectEpicMembers(harnixRoot: string, epicId: string): Promise<EpicMember[]> {
  return (await collectEpicMembersByEpic(harnixRoot, [epicId])).get(epicId) ?? [];
}

export function nextEpicMember<T extends { status: string }>(members: readonly T[]): T | null {
  return members.find((member) => member.status !== "completed" && member.status !== "cancelled") ?? null;
}
