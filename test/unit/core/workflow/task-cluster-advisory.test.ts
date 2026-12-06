import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { clearActiveTask } from "src/core/tasks/task-store.js";
import { initTaskWorkflow } from "src/core/workflow/init-task.js";
import {
  TASK_CLUSTER_MIN_OTHERS,
  TASK_CLUSTER_MIN_SHARED_KEYWORDS,
  TASK_CLUSTER_WINDOW_MS,
  findTaskCluster,
  loadTaskCluster,
  taskClusterNotice,
  type RecentTask,
} from "src/core/workflow/task-cluster-advisory.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

const NOW = "2026-10-01T10:00:00.000Z";
const recent = (id: string, title: string, overrides: Partial<RecentTask> = {}): RecentTask => ({
  id,
  title,
  status: "planning",
  createdAt: "2026-10-01T09:00:00.000Z",
  ...overrides,
});

describe("findTaskCluster", () => {
  it("names one other unfinished, non-epic task created in the window that shares two keywords", () => {
    const found = findTaskCluster("Chuẩn hóa webhook secret", NOW, [
      recent("20261001-090000-a", "Chuẩn hóa webhook Payoo"),
      recent("20261001-090001-b", "Báo cáo doanh thu tháng"),
    ]);

    expect(found.map((task) => task.id)).toEqual(["20261001-090000-a"]);
  });

  it("drops tasks outside the 24 hour window, finished tasks, epic members and future records", () => {
    const found = findTaskCluster("Chuẩn hóa webhook secret", NOW, [
      recent("old", "Chuẩn hóa webhook secret", { createdAt: "2026-09-29T09:00:00.000Z" }),
      recent("completed", "Chuẩn hóa webhook secret", { status: "completed" }),
      recent("cancelled", "Chuẩn hóa webhook secret", { status: "cancelled" }),
      recent("epic", "Chuẩn hóa webhook secret", { epicId: "20261001-080000-epic" }),
      recent("future", "Chuẩn hóa webhook secret", { createdAt: "2026-10-01T11:00:00.000Z" }),
      recent("kept", "Chuẩn hóa webhook secret"),
    ]);

    expect(found.map((task) => task.id)).toEqual(["kept"]);
  });

  it("needs at least two shared keywords", () => {
    expect(findTaskCluster("Chuẩn hóa webhook secret", NOW, [recent("a", "Báo cáo doanh thu")])).toEqual([]);
    expect(TASK_CLUSTER_MIN_SHARED_KEYWORDS).toBe(2);
    expect(TASK_CLUSTER_WINDOW_MS).toBe(24 * 60 * 60 * 1000);
  });
});

describe("taskClusterNotice", () => {
  it("stays silent for fewer than two other tasks", () => {
    expect(taskClusterNotice([])).toBeUndefined();
    expect(taskClusterNotice([recent("a", "Chuẩn hóa webhook secret")])).toBeUndefined();
    expect(TASK_CLUSTER_MIN_OTHERS).toBe(2);
  });

  it("lists the cluster and suggests one Full task or an epic", () => {
    const text = taskClusterNotice([
      recent("20261001-090000-a", "Chuẩn hóa webhook secret"),
      recent("20261001-090001-b", "Chuẩn hóa webhook Payoo"),
    ]);

    expect(text).toContain("20261001-090000-a");
    expect(text).toContain("20261001-090001-b");
    expect(text).toContain("Full");
    expect(text).toContain("epic");
  });
});

describe("workflow --init task cluster notice", () => {
  async function project(): Promise<string> {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
    return root;
  }

  it("prints a cluster notice on stderr but still creates the task", async () => {
    const root = await project();
    const first = await initTaskWorkflow(root, {
      title: "Chuẩn hóa webhook Payoo",
      slug: "standardize-webhook-payoo",
      injectedNow: "2026-10-01T09:00:00.000Z",
    });
    await clearActiveTask(join(root, ".harnix"), first.id);
    const second = await initTaskWorkflow(root, {
      title: "Chuẩn hóa webhook secret",
      slug: "standardize-webhook-secret",
      injectedNow: "2026-10-01T09:30:00.000Z",
    });
    await clearActiveTask(join(root, ".harnix"), second.id);

    const write = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    try {
      const third = await initTaskWorkflow(root, {
        title: "Chuẩn hóa webhook OnePay",
        slug: "standardize-webhook-onepay",
        injectedNow: "2026-10-01T10:00:00.000Z",
      });
      const output = write.mock.calls.map((call) => String(call[0])).join("");
      expect(output).toContain("notice: task cluster");
      expect(output).toContain(first.id);
      expect(output).toContain(second.id);
      expect(third.id).toContain("standardize-webhook-onepay");
    } finally {
      write.mockRestore();
    }
  });

  it("loads only tasks created inside the window", async () => {
    const root = await project();
    await initTaskWorkflow(root, {
      title: "Chuẩn hóa webhook Payoo",
      slug: "standardize-webhook-payoo",
      injectedNow: "2026-09-20T09:00:00.000Z",
    });

    await expect(loadTaskCluster(root, "Chuẩn hóa webhook secret", NOW)).resolves.toEqual([]);
  });
});
