import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { readArchivedTasks } from "src/core/doctor/archived-tasks.js";
import { buildCompletedTaskV3 } from "test/support/builders.js";
import { taskMonth } from "test/support/task-paths.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-doctor-archived-");

async function archived(root: string, id: string, content: string): Promise<string> {
  const directory = join(root, ".harnix", "tasks", "_archive", taskMonth(id), id);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "task.json"), content);
  return join(directory, "task.json");
}

describe("readArchivedTasks", () => {
  it("returns the valid archived tasks by folder, names the unusable ones and never writes", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });
    const good = "20260105-090000-good";
    const goodContent = JSON.stringify(buildCompletedTaskV3({ id: good }));
    const goodPath = await archived(root, good, goodContent);
    await archived(root, "20260105-090001-broken", "{ not json");

    await archived(root, "20260105-090002-renamed", goodContent);

    const { tasks, unreadable } = await readArchivedTasks(root);

    expect([...tasks.keys()]).toContain(`tasks/_archive/2026-01/${good}`);
    expect(unreadable).toEqual([
      { directory: "tasks/_archive/2026-01/20260105-090001-broken", reason: "it is not valid JSON" },
      { directory: "tasks/_archive/2026-01/20260105-090002-renamed", reason: "it names another task ID" },
    ]);
    await expect(readFile(goodPath, "utf8")).resolves.toBe(goodContent);
  });

  it("is empty when there is no archive", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "tam", root, yes: true });

    expect(await readArchivedTasks(root)).toEqual({ tasks: new Map(), unreadable: [] });
  });
});
