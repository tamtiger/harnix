import { cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

import { planArchiveTask } from "src/core/tasks/archive-one.js";
import { upsertEpic } from "src/core/epics/epic.js";
import { buildEpic } from "test/support/builders.js";
import { applyArchive } from "src/core/tasks/archive.js";
import { setActiveTask } from "src/core/tasks/task.js";
import { resolveTaskDirectory } from "src/core/tasks/task-location.js";
import { openTask, saveAll, terminalTask } from "test/support/archive-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-archive-one-");
const DONE = "20261020-100000-done";
const OTHER = "20261020-110000-other";

async function project(): Promise<string> {
  const harnixRoot = join(await temporaryRepository(), ".harnix");
  await mkdir(harnixRoot, { recursive: true });
  return harnixRoot;
}

describe("archive plan for one task", () => {
  it("chooses only the named task, finished today or cancelled", async () => {
    const root = await project();
    await saveAll(root, [
      terminalTask(DONE, { status: "cancelled", endedDaysAgo: 0 }),
      terminalTask(OTHER, { endedDaysAgo: 90 }),
    ]);
    expect(await planArchiveTask(root, DONE)).toMatchObject({ tasks: [DONE], epics: [], skipped: [] });
  });

  it("refuses the parent of an open follow-up, an archived task, a second copy and a broken record", async () => {
    const root = await project();
    const child = { ...openTask("20261021-100000-child"), followUpOf: DONE };
    await saveAll(root, [
      terminalTask(DONE, { endedDaysAgo: 1 }),
      terminalTask(OTHER, { endedDaysAgo: 1 }),
      terminalTask("20261020-120000-broken", { endedDaysAgo: 1 }),
      child,
    ]);
    await expect(planArchiveTask(root, DONE)).rejects.toThrow(/follows up on/u);

    await writeFile(join(await resolveTaskDirectory(root, "20261020-120000-broken"), "task.json"), "{");
    await expect(planArchiveTask(root, "20261020-120000-broken")).rejects.toThrow(/cannot be read[^]*harnix doctor/u);

    const live = await resolveTaskDirectory(root, OTHER);
    await applyArchive(root, await planArchiveTask(root, OTHER), { replan: () => planArchiveTask(root, OTHER) });
    await expect(planArchiveTask(root, OTHER)).rejects.toThrow(`harnix archive --restore ${OTHER}`);
    await cp(await resolveTaskDirectory(root, OTHER), live, { recursive: true });
    await expect(planArchiveTask(root, OTHER)).rejects.toThrow(/already has a copy/u);
  });

  it("explains why the epic of a member stays instead of naming a command that would refuse it too", async () => {
    const root = await project();
    const epicId = "20261020-090000-flat-epic";
    await mkdir(join(root, "epics"), { recursive: true });
    await writeFile(join(root, "epics", `${epicId}.json`), JSON.stringify(buildEpic({ id: epicId })));
    await saveAll(root, [terminalTask(DONE, { endedDaysAgo: 60, epicId })]);
    await expect(planArchiveTask(root, DONE)).rejects.toThrow(/older layout[^]*harnix update/u);
  });

  it("names the unreadable member that holds an epic back", async () => {
    const root = await project();
    const epicId = "20261020-090000-epic";
    await upsertEpic(dirname(root), buildEpic({ id: epicId }));
    await saveAll(root, [
      terminalTask(DONE, { endedDaysAgo: 60, epicId }),
      terminalTask(OTHER, { endedDaysAgo: 60, epicId }),
    ]);
    const broken = join(await resolveTaskDirectory(root, OTHER), "task.json");
    await writeFile(broken, `{ "epicId": "${epicId}", `);
    await expect(planArchiveTask(root, DONE)).rejects.toThrow(/cannot be read[^]*harnix doctor/u);
  });

  it("says which member holds the epic back: the active one, or one with a second copy in the archive", async () => {
    const root = await project();
    const epicId = "20261020-090000-epic";
    await upsertEpic(dirname(root), buildEpic({ id: epicId }));
    await saveAll(root, [
      terminalTask(DONE, { endedDaysAgo: 60, epicId }),
      terminalTask(OTHER, { endedDaysAgo: 60, epicId }),
    ]);
    await setActiveTask(root, OTHER);
    await expect(planArchiveTask(root, DONE)).rejects.toThrow(/is the active task[^]*harnix pause/u);

    await cp(await resolveTaskDirectory(root, OTHER), join(root, "tasks", "_archive", "2026-10", OTHER), {
      recursive: true,
    });
    await expect(planArchiveTask(root, DONE)).rejects.toThrow(/already has a copy in the archive/u);
  });

  it("refuses an id that is not one", async () => {
    await expect(planArchiveTask(await project(), "../x")).rejects.toThrow(/was not found/u);
  });
});
