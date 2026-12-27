import { readdir, readFile, rmdir } from "node:fs/promises";

import { resolveSafeProjectPath } from "src/utils/paths.js";
import { ARCHIVE_DIRECTORY, isMonthBucket, locateTask } from "./task-location.js";

/**
 * When a task whose record breaks a schema rule ended, or `undefined` unless the record still says plainly that it is
 * a finished Harnix task with this ID. Such a task cannot be resumed or repaired by a command, and moving its folder
 * changes no byte of it, so it should not stay among the live tasks for ever.
 */
export async function readFinishedRecord(harnixRoot: string, id: string): Promise<number | undefined> {
  try {
    const location = await locateTask(harnixRoot, id);
    const record = JSON.parse(await readFile(`${location?.directory ?? ""}/task.json`, "utf8")) as Record<
      string,
      unknown
    > | null;
    if (record?.["generator"] !== "harnix" || record["id"] !== id) return undefined;
    const field = { completed: "completedAt", cancelled: "cancelledAt" }[String(record["status"])];
    if (field === undefined) return undefined;
    const ended = Date.parse(String(record[field] ?? record["updatedAt"]));
    return Number.isNaN(ended) ? undefined : ended;
  } catch {
    return undefined;
  }
}

/** Removes the month folders that hold nothing any more; `rmdir` refuses one that still has an entry. */
export async function removeEmptyBuckets(harnixRoot: string): Promise<void> {
  for (const store of ["tasks", "epics"].flatMap((kind) => [kind, `${kind}/${ARCHIVE_DIRECTORY}`])) {
    const children = await readdir(await resolveSafeProjectPath(harnixRoot, store), { withFileTypes: true }).catch(
      () => [],
    );
    for (const child of children)
      if (child.isDirectory() && isMonthBucket(child.name))
        await rmdir(await resolveSafeProjectPath(harnixRoot, `${store}/${child.name}`)).catch(() => undefined);
  }
}
