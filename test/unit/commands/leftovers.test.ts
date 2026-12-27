import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { runLeftovers, type LeftoversList, type LeftoversOptions } from "src/commands/leftovers.js";
import { taskFilePath } from "src/core/tasks/task-location.js";
import { NOW, openTask, saveAll, terminalTask } from "test/support/archive-fixtures.js";
import { createTestProject } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-leftovers-command-");
const DONE = "20261020-100000-done";
const OPEN = "20261021-100000-open";
const git = () => Promise.resolve("");

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await createTestProject(root);
  const risks = ["Còn nợ: chạy thật trên macOS", "Còn nợ: viết tài liệu", "Chưa kiểm trên Kiro", "Cache có thể lớn"];
  await saveAll(join(root, ".harnix"), [
    {
      ...terminalTask(DONE, { endedDaysAgo: 3 }),
      residualRisks: risks.map((text, index) => ({ id: `r-${index + 1}`, text, severity: "low" as const })),
    },
    openTask(OPEN),
  ]);
  return root;
}
const list = async (root: string, options: LeftoversOptions = {}): Promise<LeftoversList> => {
  const result = await runLeftovers(root, { now: NOW, git, ...options });
  if (result.action !== "list") throw new Error("Expected a listing.");
  return result;
};

describe("harnix leftovers", () => {
  it("lists every group with its real total and cuts a long one", async () => {
    const result = await list(await project(), { limit: 1 });

    expect(result).toMatchObject({ generator: "harnix", schemaVersion: 1, status: "ready" });
    expect(result.summary).toMatchObject({ openTasks: 1, owed: 2, maybeOwed: 1, unproven: 0, otherRisks: 1, done: 0 });
    expect(result.owed).toMatchObject({ total: 2, truncated: true, items: [{ ref: `${DONE}/r-1` }] });
    expect(result.openTasks).toMatchObject({ total: 1, truncated: false, items: [{ id: OPEN }] });
  });

  it("hides a done item until it is reopened and never touches the task record", async () => {
    const root = await project();
    const record = await taskFilePath(join(root, ".harnix"), DONE, "task.json");
    const before = await readFile(record);
    const ref = `${DONE}/r-1`;

    await expect(runLeftovers(root, { now: NOW, done: [ref, ref], note: "đã chạy trên macOS" })).resolves.toMatchObject(
      {
        action: "done",
        changed: [ref],
      },
    );
    const hidden = await list(root);
    expect(hidden.owed.items.map((item) => item.ref)).toEqual([`${DONE}/r-2`]);
    expect(hidden.summary).toMatchObject({ owed: 1, done: 1 });
    const shown = await list(root, { includeDone: true });
    expect(shown.owed.items[0]).toMatchObject({ ref, done: { note: "đã chạy trên macOS" } });
    expect(shown.summary.owed).toBe(1);

    await runLeftovers(root, { now: NOW, reopen: [ref] });
    expect((await list(root)).owed.total).toBe(2);
    expect((await readFile(record)).equals(before)).toBe(true);
  });

  it("refuses an unknown ref before writing anything and suggests the nearest one", async () => {
    const root = await project();
    const marking = runLeftovers(root, { now: NOW, done: [`${DONE}/r-1`, `${DONE}/r-x`], note: "đã xong" });

    await expect(marking).rejects.toThrow(/No leftover has the ref/u);
    expect((await list(root)).summary.done).toBe(0);
    await expect(runLeftovers(root, { now: NOW, done: [OPEN], note: "đã xong" })).rejects.toThrow(/harnix resume/u);
    await expect(runLeftovers(root, { now: NOW, done: [`${DONE}/r-4`], note: "đã xong" })).rejects.toThrow(/ref/u);
  });

  it("says partial and how much it skipped when a task or a mark is broken", async () => {
    const root = await project();
    const broken = join(root, ".harnix", "tasks", "2026-10", "20261022-100000-broken");
    await mkdir(broken, { recursive: true });
    await writeFile(join(broken, "task.json"), "{");
    await mkdir(join(root, ".harnix", "workspace", "tam"), { recursive: true });
    await writeFile(join(root, ".harnix", "workspace", "tam", "leftovers.jsonl"), "{ cut\n");

    const result = await list(root);

    expect(result.status).toBe("partial");
    expect(result.summary).toMatchObject({ unreadableTasks: 1, skippedMarkLines: 1, owed: 2 });
    expect(result.unreadable).toEqual(["20261022-100000-broken"]);
  });

  it("can still reopen a mark whose task is gone", async () => {
    const root = await project();
    const ref = "20260101-100000-gone/r-1";
    const mark = { schemaVersion: 1, generator: "harnix", id: "m", ref, action: "done", note: "đã xong" };
    await mkdir(join(root, ".harnix", "workspace", "tam"), { recursive: true });
    await writeFile(
      join(root, ".harnix", "workspace", "tam", "leftovers.jsonl"),
      `${JSON.stringify({ ...mark, recordedAt: "2026-01-02T00:00:00.000+07:00" })}\n`,
    );

    await expect(runLeftovers(root, { now: NOW, reopen: [ref] })).resolves.toMatchObject({ changed: [ref] });
  });

  it.each<[LeftoversOptions, RegExp]>([
    [{ done: ["a"], reopen: ["b"] }, /only one of/u],
    [{ done: ["a"], limit: 3 }, /belong to the listing/u],
    [{ note: "vì sao" }, /--note only goes with --done/u],
    [{ done: ["a"] }, /--note/u],
    [{ reopen: Array.from({ length: 101 }, (_, index) => `r-${index}`) }, /At most 100/u],
  ])("refuses the combination %j", async (options, message) => {
    await expect(runLeftovers(await project(), options)).rejects.toThrow(message);
  });

  it("needs an initialized project", async () => {
    await expect(runLeftovers(await temporaryRepository(), {})).rejects.toThrow(/Leftovers/u);
  });
});
