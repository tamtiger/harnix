import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { collectLeftovers } from "src/core/leftovers/collect.js";
import { applyArchive, planArchive } from "src/core/tasks/archive.js";
import { NOW, openTask, saveAll, terminalTask } from "test/support/archive-fixtures.js";
import { createTestProject } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-leftovers-");
const OLD = "20260801-100000-old";
const RECENT = "20261020-100000-recent";
const OPEN = "20260701-100000-open";

const owing = (id: string, endedDaysAgo: number) => ({
  ...terminalTask(id, { endedDaysAgo }),
  residualRisks: [{ id: "r-1", text: "Còn nợ: chạy thật", severity: "low" as const }],
});

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await createTestProject(root);
  const harnixRoot = join(root, ".harnix");
  await saveAll(harnixRoot, [owing(OLD, 80), owing(RECENT, 3), openTask(OPEN)]);
  return harnixRoot;
}

describe("collectLeftovers", () => {
  it("reads live and archived tasks, newest first", async () => {
    const harnixRoot = await project();
    await applyArchive(harnixRoot, await planArchive(harnixRoot, { days: 30, now: NOW }));

    const found = await collectLeftovers(harnixRoot, { now: NOW });

    expect(found.owed.map((item) => item.ref)).toEqual([`${RECENT}/r-1`, `${OLD}/r-1`]);
    expect(found.openTasks.map((task) => task.id)).toEqual([OPEN]);
    expect(found).toMatchObject({ scanned: 3, unreadable: [], unscanned: 0 });
  });

  it("narrows completed tasks by --days but always lists an unfinished one", async () => {
    const found = await collectLeftovers(await project(), { now: NOW, days: 7 });

    expect(found.owed.map((item) => item.ref)).toEqual([`${RECENT}/r-1`]);
    expect(found.openTasks.map((task) => task.id)).toEqual([OPEN]);
  });

  it("names a task it cannot read and counts the ones past the scan limit", async () => {
    const harnixRoot = await project();
    const broken = join(harnixRoot, "tasks", "2026-10", "20261021-100000-broken");
    await mkdir(broken, { recursive: true });
    await writeFile(join(broken, "task.json"), "{ not json");

    const found = await collectLeftovers(harnixRoot, { now: NOW, maxTasks: 2 });

    expect(found.unreadable).toEqual(["20261021-100000-broken"]);
    expect(found).toMatchObject({ scanned: 2, unscanned: 2 });
    expect(found.owed.map((item) => item.ref)).toEqual([`${RECENT}/r-1`]);
  });
});
