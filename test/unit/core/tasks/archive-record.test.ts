import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { upsertEpic } from "src/core/epics/epic.js";
import { readFinishedRecord, removeEmptyBuckets } from "src/core/tasks/archive-record.js";
import { planArchiveTask } from "src/core/tasks/archive-one.js";
import { applyArchive, planArchive, restoreFromArchive } from "src/core/tasks/archive.js";
import { buildEpic } from "test/support/builders.js";
import { daysAgo, NOW, saveAll, terminalTask } from "test/support/archive-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-archive-record-");
const options = { days: 30, now: NOW };
const ID = "20260813-104800-early-schema";

async function project(): Promise<{ root: string; harnixRoot: string }> {
  const root = await temporaryRepository();
  await mkdir(join(root, ".harnix"), { recursive: true });
  return { root, harnixRoot: join(root, ".harnix") };
}

/** A finished record that breaks the schema, as early agents wrote it: an unknown check scope. */
async function writeBroken(harnixRoot: string, id: string, overrides: object = {}, store = "tasks"): Promise<string> {
  const task = terminalTask(id, { endedDaysAgo: 60 });
  const record = { ...task, validationPlan: [{ ...task.validationPlan[0], scope: "broader" }], ...overrides };
  const directory = join(harnixRoot, store, `${id.slice(0, 4)}-${id.slice(4, 6)}`, id);
  await mkdir(directory, { recursive: true });
  const text = JSON.stringify(record);
  await writeFile(join(directory, "task.json"), text);
  return text;
}

describe("finished records that break the schema", () => {
  it("are archived byte for byte, their empty month folder goes too, and they can be restored", async () => {
    const { harnixRoot } = await project();
    const text = await writeBroken(harnixRoot, ID);
    const plan = await planArchive(harnixRoot, options);
    expect(plan).toMatchObject({ tasks: [ID], invalid: [] });
    expect((await planArchiveTask(harnixRoot, ID)).tasks).toEqual([ID]);

    expect(await applyArchive(harnixRoot, plan)).toMatchObject({ tasks: [ID], failed: [] });
    expect(await readFile(join(harnixRoot, "tasks/_archive/2026-08", ID, "task.json"), "utf8")).toBe(text);
    expect(existsSync(join(harnixRoot, "tasks/2026-08"))).toBe(false);

    expect((await restoreFromArchive(harnixRoot, ID)).restored).toEqual([ID]);
    expect(await readFile(join(harnixRoot, "tasks/2026-08", ID, "task.json"), "utf8")).toBe(text);
    expect(existsSync(join(harnixRoot, "tasks/_archive/2026-08"))).toBe(false);
  });

  it.each([
    ["an unfinished status", { status: "in_progress" }],
    ["another ID", { id: "20260813-104800-other" }],
    ["another generator", { generator: "x" }],
    ["no readable end", { completedAt: "soon" }],
    ["an epic", { epicId: "20260801-090000-some-epic" }],
  ])("stay and are named when the record has %s", async (_name, overrides) => {
    const { harnixRoot } = await project();
    await writeBroken(harnixRoot, ID, overrides);
    expect(await planArchive(harnixRoot, options)).toMatchObject({ tasks: [], invalid: [ID] });
  });

  it("stay while recent, and while the archive holds the same ID", async () => {
    const { harnixRoot } = await project();
    await writeBroken(harnixRoot, ID, { completedAt: daysAgo(5) });
    expect((await planArchive(harnixRoot, options)).skipped).toEqual([{ kind: "task", id: ID, reason: "too-recent" }]);
    await writeBroken(harnixRoot, ID);
    await writeBroken(harnixRoot, ID, {}, "tasks/_archive");
    expect(await planArchive(harnixRoot, options)).toMatchObject({ tasks: [], invalid: [ID] });
  });

  it("do not stop the restore of an epic, and one that names the epic comes back with it", async () => {
    const { root, harnixRoot } = await project();
    const epicId = "20260801-090000-done-epic";
    const member = "20260801-100000-member";
    await upsertEpic(root, buildEpic({ id: epicId }));
    await saveAll(harnixRoot, [terminalTask(member, { endedDaysAgo: 60, epicId })]);
    await writeBroken(harnixRoot, ID);
    await applyArchive(harnixRoot, await planArchive(harnixRoot, options));
    const broken = "20260802-100000-broken-member";
    await writeBroken(harnixRoot, broken, { epicId }, "tasks/_archive");

    expect((await restoreFromArchive(harnixRoot, epicId)).restored).toEqual([epicId, member, broken]);
    expect(existsSync(join(harnixRoot, "tasks/_archive/2026-08", ID))).toBe(true);
    expect(existsSync(join(harnixRoot, "epics/_archive/2026-08"))).toBe(false);
  });

  it("have no end when there is no record", async () => {
    expect(await readFinishedRecord((await project()).harnixRoot, ID)).toBeUndefined();
  });
});

describe("removeEmptyBuckets", () => {
  it("removes empty month folders only", async () => {
    const { harnixRoot } = await project();
    for (const path of ["tasks/2026-08", "epics/2026-09", "tasks/_archive/2026-07", "tasks/notes", "tasks/2026-10/x"])
      await mkdir(join(harnixRoot, path), { recursive: true });
    await writeFile(join(harnixRoot, "epics", "2026-10"), "a file");
    await removeEmptyBuckets(harnixRoot);
    const left = [
      "tasks/2026-08",
      "epics/2026-09",
      "tasks/_archive/2026-07",
      "tasks/notes",
      "tasks/2026-10/x",
      "epics/2026-10",
    ];
    expect(left.filter((path) => existsSync(join(harnixRoot, path)))).toEqual(left.slice(3));
  });
});
