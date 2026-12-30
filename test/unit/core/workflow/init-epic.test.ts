import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { detailPublicEpic } from "src/commands/epic.js";
import { loadEpicRecord } from "src/core/epics/epic.js";
import { loadTask, resolveActiveTask } from "src/core/tasks/task.js";
import { epicSizeAdvisories } from "src/core/workflow/epic-size-advisory.js";
import { taskFilePath } from "src/core/tasks/task-location.js";
import { initEpicWorkflow } from "src/core/workflow/init-epic.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();
const NOW = "2026-11-24T04:00:00.000Z";

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "test", "sample.test.ts"), "");
  return root;
}

const loadTaskRecord = async (root: string, id: string) =>
  loadTask(await taskFilePath(join(root, ".harnix"), id, "task.json"));

const MEMBERS = ["Thêm cổng kiểm|add-gate", "Đồng bộ tài liệu|sync-docs", "Phát hành|release"];

describe("initEpicWorkflow", () => {
  it("creates the epic and every member in one save with increasing ids and the first member active", async () => {
    const root = await project();

    const result = await initEpicWorkflow(root, {
      title: "Epic thử",
      slug: "trial-epic",
      goal: "Mục tiêu",
      members: MEMBERS,
      injectedNow: NOW,
    });

    expect(result.dryRun).toBe(false);
    expect(result.epic.id).toBe("20261124-040000-trial-epic");
    expect(result.members.map(({ id }) => id)).toEqual([
      "20261124-040001-add-gate",
      "20261124-040002-sync-docs",
      "20261124-040003-release",
    ]);
    expect(result.members[0]?.checks.length).toBeGreaterThan(0);
    expect((await resolveActiveTask(`${root}/.harnix`))?.id).toBe("20261124-040001-add-gate");
    const epic = await loadEpicRecord(root, result.epic.id);
    expect(epic).toMatchObject({ title: "Epic thử", goal: "Mục tiêu", createdAt: NOW });
    const detail = await detailPublicEpic(root, result.epic.id, false);
    expect("members" in detail && detail.members.map(({ status }) => status)).toEqual([
      "planning",
      "planning",
      "planning",
    ]);
  });

  it("creates every member as Full with prd.md and plan.md for the first one when mode is full", async () => {
    const root = await project();

    const result = await initEpicWorkflow(root, {
      title: "Epic thử",
      slug: "trial-epic",
      members: MEMBERS,
      mode: "full",
      injectedNow: NOW,
    });

    const detail = await detailPublicEpic(root, result.epic.id, false);
    expect("members" in detail && detail.members.map((member) => (member as { mode?: string }).mode)).toEqual([
      "full",
      "full",
      "full",
    ]);
    expect(result.task?.mode).toBe("full");
    const directory = `${root}/.harnix/tasks/2026-11/${result.members[0]?.id as string}`;
    expect((await readFile(`${directory}/prd.md`, "utf8")).length).toBeGreaterThan(0);
    expect((await readFile(`${directory}/plan.md`, "utf8")).length).toBeGreaterThan(0);
  });

  it("keeps every member Lite without a mode and rejects a value that is neither lite nor full", async () => {
    const root = await project();

    const result = await initEpicWorkflow(root, {
      title: "Epic thử",
      slug: "trial-epic",
      members: MEMBERS,
      injectedNow: NOW,
    });
    expect(result.task?.mode).toBe("lite");

    await expect(
      initEpicWorkflow(await project(), { title: "Epic", slug: "bad-mode", members: MEMBERS, mode: "medium" }),
    ).rejects.toThrow(/lite or full/u);
  });

  it("mentions another epic nobody started, never itself, and survives an unreadable epic", async () => {
    const root = await project();
    const epic = (slug: string, injectedNow: string, dryRun = false) =>
      initEpicWorkflow(root, {
        title: "Epic thử",
        goal: "Mục tiêu",
        slug,
        members: MEMBERS,
        mode: "full",
        dryRun,
        injectedNow,
      });

    expect((await epic("first-epic", NOW)).advisories).toEqual([]);
    await mkdir(join(root, ".harnix/epics/2026-11/20261124-030000-broken"), { recursive: true });
    await writeFile(join(root, ".harnix/epics/2026-11/20261124-030000-broken/epic.json"), "{");
    await rm(join(root, ".harnix/tasks/.active"));

    const preview = await epic("second-epic", "2026-11-24T05:00:00.000Z", true);
    const created = await epic("second-epic", "2026-11-24T05:00:00.000Z");
    for (const { advisories } of [preview, created]) {
      expect(advisories).toHaveLength(1);
      expect(advisories[0]).toContain("20261124-040000-first-epic");
      expect(advisories[0]).not.toContain("second-epic");
      expect(advisories[0]).not.toContain("broken");
    }
  });

  it("says the goal copies the title when --goal is missing or repeats it, and still creates the epic", async () => {
    for (const goal of [undefined, "  Epic thử "]) {
      const result = await initEpicWorkflow(await project(), {
        title: "Epic thử",
        slug: "no-goal",
        members: MEMBERS,
        mode: "full",
        injectedNow: NOW,
        ...(goal === undefined ? {} : { goal }),
      });

      expect(result.dryRun).toBe(false);
      expect(result.advisories).toHaveLength(1);
      expect(result.advisories[0]).toContain("--goal");
    }
  });

  it("returns the advisories for three Lite members and none for Full members", async () => {
    const lite = await initEpicWorkflow(await project(), {
      title: "Epic thử",
      slug: "lite-epic",
      members: MEMBERS,
      dryRun: true,
      injectedNow: NOW,
    });
    expect(lite.advisories.join("\n")).toContain("--mode full");

    const full = await initEpicWorkflow(await project(), {
      title: "Epic thử",
      slug: "full-epic",
      goal: "Mục tiêu",
      members: MEMBERS,
      mode: "full",
      dryRun: true,
      injectedNow: NOW,
    });
    expect(full.advisories).toEqual([]);
  });

  it("writes nothing with dryRun and still reports the planned ids", async () => {
    const root = await project();

    const result = await initEpicWorkflow(root, {
      title: "Epic thử",
      slug: "trial-epic",
      members: MEMBERS,
      dryRun: true,
      injectedNow: NOW,
    });

    expect(result.dryRun).toBe(true);
    expect(result.task).toBeUndefined();
    expect(result.members).toHaveLength(3);
    expect(await resolveActiveTask(`${root}/.harnix`)).toBeUndefined();
    expect(await loadEpicRecord(root, result.epic.id)).toBeUndefined();
  });

  it("reports every problem in one error with the corrected command", async () => {
    const root = await project();

    const failure = initEpicWorkflow(root, {
      title: "Epic có dấu",
      members: ["Chỉ tiêu đề", "Trùng|same", "Trùng khác|same", "Thiếu slug|"],
    });

    await expect(failure).rejects.toThrow(/has \d problems/u);
    await expect(failure).rejects.toThrow(/not plain ASCII/u);
    await expect(failure).rejects.toThrow(/"Chỉ tiêu đề" must be/u);
    await expect(failure).rejects.toThrow(/slug same is used twice/u);
    await expect(failure).rejects.toThrow(/Gợi ý: lệnh mẫu: harnix workflow --init-epic/u);
  });

  it("advises merging only when an epic has more than four members", () => {
    expect(epicSizeAdvisories(4)).toEqual([]);
    const advice = epicSizeAdvisories(6);

    expect(advice).toHaveLength(1);
    expect(advice[0]).toContain("6 members");
    expect(advice[0]).toContain("harnix skill harnix-plan --reference epic");
  });

  it("refuses one member, since an epic groups at least two tasks", async () => {
    const root = await project();

    await expect(initEpicWorkflow(root, { title: "Epic", slug: "solo", members: ["Một mình|alone"] })).rejects.toThrow(
      /at least 2 tasks/u,
    );
  });

  it("refuses a member slug that is not english kebab-case", async () => {
    const root = await project();

    await expect(
      initEpicWorkflow(root, { title: "Epic", slug: "bad", members: ["A|Bad Slug", "B|good-slug"] }),
    ).rejects.toThrow(/english-kebab-case/u);
  });
});

describe("initEpicWorkflow members with their own directory and command", () => {
  it("writes them into the check of that member only", async () => {
    const root = await project();
    await mkdir(join(root, "api"), { recursive: true });
    await writeFile(join(root, "api", "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
    await writeFile(join(root, "api", "a.test.ts"), "");

    const result = await initEpicWorkflow(root, {
      title: "Epic thử",
      slug: "trial-epic",
      members: ["Một|first|cwd=api|command=node --test a|b", "Hai|second"],
      injectedNow: NOW,
    });

    const checks = async (id: string) => (await loadTaskRecord(root, id)).validationPlan;
    expect(await checks(result.members[0]!.id)).toEqual([
      expect.objectContaining({ cwd: "api", command: "node --test a|b" }),
    ]);
    expect((await checks(result.members[1]!.id))[0]).not.toHaveProperty("cwd");
  });

  it("names --init-epic in the example when no test command is found", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(
      initEpicWorkflow(root, { title: "Epic", slug: "e", members: ["Một|first", "Hai|second"], injectedNow: NOW }),
    ).rejects.toThrow(/harnix workflow --init-epic [^\n]*--command/u);
  });
});
