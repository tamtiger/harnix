import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { detailPublicEpic, type PublicEpicDetailResult } from "src/commands/epic.js";
import { initializeProject } from "src/commands/init.js";
import { readConfig, writeConfig } from "src/core/config/config.js";
import { upsertEpic, validateEpic } from "src/core/epics/epic.js";
import { saveTask, type TaskRecordV3 } from "src/core/tasks/task.js";
import { buildCriterion, buildEpic, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

describe("EpicRecord validation", () => {
  const stamp = { createdAt: "2026-09-24T04:00:00Z", updatedAt: "2026-09-24T04:00:00Z" };

  it("accepts a valid epic record", () => {
    const valid = buildEpic({
      id: "my-epic",
      title: "Tính năng lớn",
      goal: "Thêm roadmap cho epic tracking",
      ...stamp,
    });
    expect(validateEpic(valid)).toEqual(valid);
  });

  it("accepts a valid epic with nonGoals", () => {
    const valid = buildEpic({ id: "epic-2", title: "Khác", goal: "Khác", nonGoals: ["Không làm gì"], ...stamp });
    expect(validateEpic(valid)).toEqual(valid);
  });

  it("rejects epic missing required field", () => {
    const invalid: Record<string, unknown> = { ...buildEpic({ id: "my-epic", title: "Tính năng", ...stamp }) };
    delete invalid.goal;
    expect(() => validateEpic(invalid)).toThrow();
  });

  it("rejects epic with unknown field", () => {
    const invalid = {
      ...buildEpic({ id: "my-epic", title: "Tính năng", goal: "Mục tiêu", ...stamp }),
      extraField: "should-not-be-here",
    };
    expect(() => validateEpic(invalid)).toThrow();
  });

  const temporaryRepository = useTemporaryRepositories();

  it("persists epic record into dedicated folder and regenerates markdown derived view", async () => {
    const root = await temporaryRepository();
    const epic = validateEpic(buildEpic({ id: "my-epic", title: "Tính năng lớn", goal: "Thêm roadmap", ...stamp }));

    await upsertEpic(root, epic);
    const jsonContent = await readFile(join(root, ".harnix", "epics", "my-epic", "epic.json"), "utf8");
    expect(JSON.parse(jsonContent).id).toBe("my-epic");

    const mdContent = await readFile(join(root, ".harnix", "epics", "my-epic", "epic.md"), "utf8");
    expect(mdContent).toContain("Tính năng lớn");
    expect(mdContent).toContain("Thêm roadmap");
  });

  it("writes both epic files atomically into folder: whole files, a final newline and no temporary leftovers", async () => {
    const root = await temporaryRepository();
    const epic = validateEpic(buildEpic({ id: "atomic-epic", title: "Epic", goal: "Goal", ...stamp }));

    await upsertEpic(root, epic);
    await upsertEpic(root, validateEpic({ ...epic, goal: "A different goal" }));

    const directory = join(root, ".harnix", "epics", "atomic-epic");
    const json = await readFile(join(directory, "epic.json"), "utf8");
    expect(json.endsWith("}\n")).toBe(true);
    expect(JSON.parse(json).goal).toBe("A different goal");
    expect((await readFile(join(directory, "epic.md"), "utf8")).endsWith("\n")).toBe(true);
    expect((await readdir(directory)).sort()).toEqual(["epic.json", "epic.md"]);
  });
});

const renderRepository = useTemporaryRepositories("harnix-epic-render-");

function memberTask(id: string, status: "planning" | "completed", title: string): TaskRecordV3 {
  const stamp = "2026-09-28T13:58:01.000Z";
  const completed = status === "completed";
  return buildTaskV3({
    id,
    title,
    status,
    checkpoint: completed ? "finishing" : "planning",
    goal: `Goal of ${title}`,
    acceptanceCriteria: [
      buildCriterion({ status: completed ? "waived" : "pending", ...(completed ? { waiverReason: "test" } : {}) }),
    ],
    createdAt: stamp,
    updatedAt: stamp,
    epicId: "render-epic",
    ...(completed ? { completedAt: stamp } : {}),
  });
}

describe("epic page renderer", () => {
  const epic = buildEpic({
    id: "render-epic",
    title: "Render epic",
    goal: "Epic goal",
    nonGoals: ["Không viết lại từ đầu.", "Không thêm telemetry."],
    createdAt: "2026-09-28T13:58:01.000Z",
    updatedAt: "2026-09-28T13:58:01.000Z",
  });

  async function project(): Promise<string> {
    const root = await renderRepository();
    await initializeProject({ root, developer: "tam", yes: true });
    await writeConfig(join(root, ".harnix", "config.yaml"), {
      ...(await readConfig(join(root, ".harnix", "config.yaml"))),
      timezone: "Asia/Ho_Chi_Minh",
    });
    return root;
  }

  it("renders a blank line before every heading, the non-goals and the next task", async () => {
    const root = await project();
    await saveTask(join(root, ".harnix"), memberTask("20260928-100000-done", "completed", "Done task"));
    await saveTask(join(root, ".harnix"), memberTask("20260928-100001-open", "planning", "Open task"));

    await upsertEpic(root, epic);

    const page = await readFile(join(root, ".harnix", "epics", "render-epic", "epic.md"), "utf8");
    expect(page).toBe(
      [
        "# Epic: Render epic",
        "",
        "**Tiến độ:** 1/2 task xong. Tiếp theo: Open task (planning).",
        "",
        "Epic goal",
        "",
        "- **Cập nhật:** 2026-09-28 20:58:01 +07:00",
        "",
        "## Ngoài phạm vi",
        "",
        "- Không viết lại từ đầu.",
        "- Không thêm telemetry.",
        "",
        "## Task thành viên (2)",
        "",
        "| # | Task | Loại | Trạng thái | Tiêu chí đạt |",
        "|---|------|------|------------|--------------|",
        "| 1 | Done task | Lite | completed | 0/1 |",
        "| 2 | Open task | Lite | planning | 0/1 |",
        "",
        "### 1. Done task",
        "",
        "`20260928-100000-done`",
        "",
        "Goal of Done task",
        "",
        "### 2. Open task",
        "",
        "`20260928-100001-open`",
        "",
        "Goal of Open task",
        "",
        "- [ ] One",
        "",
      ].join("\n"),
    );
    expect(page).not.toMatch(/[^\n]\n#/u);
  });

  it("names the task being worked on as current, not next, and keeps a pipe in a title inside its cell", async () => {
    const root = await project();
    const running = { ...memberTask("20260928-100001-open", "planning", "A | B"), status: "in_progress" as const };
    await saveTask(join(root, ".harnix"), { ...running, checkpoint: "implementing" as const });

    await upsertEpic(root, epic);

    const page = await readFile(join(root, ".harnix", "epics", "render-epic", "epic.md"), "utf8");
    expect(page).toContain("Đang làm: A | B (in_progress).");
    expect(page).toContain("| 1 | A \\| B | Lite | in_progress | 0/1 |");
  });

  it("says so when there are no members or every member is finished, and omits empty non-goals", async () => {
    const root = await project();
    const withoutNonGoals = Object.fromEntries(
      Object.entries(epic).filter(([key]) => key !== "nonGoals"),
    ) as unknown as typeof epic;

    await upsertEpic(root, withoutNonGoals);
    const empty = await readFile(join(root, ".harnix", "epics", "render-epic", "epic.md"), "utf8");
    await saveTask(join(root, ".harnix"), memberTask("20260928-100000-done", "completed", "Done task"));
    await upsertEpic(root, withoutNonGoals);
    const finished = await readFile(join(root, ".harnix", "epics", "render-epic", "epic.md"), "utf8");

    expect(empty).not.toContain("Ngoài phạm vi");
    expect(empty).toContain("**Tiến độ:** chưa có task thành viên.");
    expect(finished).toContain("**Tiến độ:** 1/1 task xong.\n");
  });

  it("lists the next task in the JSON view exactly as the page does", async () => {
    const root = await project();
    await saveTask(join(root, ".harnix"), memberTask("20260928-100000-done", "completed", "Done task"));
    await saveTask(join(root, ".harnix"), memberTask("20260928-100001-open", "planning", "Open task"));
    await upsertEpic(root, epic);

    const detail = await detailPublicEpic(root, "render-epic");

    expect(detail.nextTask?.id).toBe("20260928-100001-open");
    expect((detail as PublicEpicDetailResult).members.map((member) => member.mode)).toEqual(["lite", "lite"]);
    expect(await readFile(join(root, ".harnix", "epics", "render-epic", "epic.md"), "utf8")).toContain(
      `\`${detail.nextTask!.id}\``,
    );
  });

  it("links the supporting documents when research.md and spec.md exist", async () => {
    const root = await project();
    const folder = join(root, ".harnix", "epics", "render-epic");
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "research.md"), "# Research\n");
    await writeFile(join(folder, "spec.md"), "# Spec\n");

    await upsertEpic(root, epic);

    const page = await readFile(join(folder, "epic.md"), "utf8");
    expect(page).toContain("## Tài liệu kèm theo");
    expect(page).toContain("- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.");
    expect(page).toContain("- [`spec.md`](./spec.md) — Đặc tả thiết kế miền & hợp đồng kiến trúc.");
  });
});

describe("epic order", () => {
  const A = "20260928-100000-first";
  const B = "20260928-100001-second";
  const ordered = buildEpic({
    id: "ordered-epic",
    title: "Ordered",
    goal: "Goal",
    order: [B, A],
    createdAt: "2026-09-28T13:58:01.000Z",
    updatedAt: "2026-09-28T13:58:01.000Z",
  });

  it("validates the order field and still reads an epic without one", () => {
    expect(validateEpic(ordered).order).toEqual([B, A]);
    expect(() => validateEpic({ ...ordered, order: [A, A] })).toThrow(/duplicate/iu);
    expect(() => validateEpic({ ...ordered, order: "x" })).toThrow(/order/u);
    expect(validateEpic(buildEpic({ id: "plain", title: "t", goal: "g" })).order).toBeUndefined();
  });

  it("picks the next task and renders the members in the declared order", async () => {
    const root = await renderRepository();
    await initializeProject({ root, developer: "tam", yes: true });
    const member = (id: string, title: string) => ({ ...memberTask(id, "planning", title), epicId: "ordered-epic" });
    await saveTask(join(root, ".harnix"), member(A, "First task"));
    await saveTask(join(root, ".harnix"), member(B, "Second task"));
    await upsertEpic(root, ordered);

    const detail = (await detailPublicEpic(root, "ordered-epic")) as PublicEpicDetailResult;
    const page = await readFile(join(root, ".harnix", "epics", "ordered-epic", "epic.md"), "utf8");

    expect(detail.nextTask?.id).toBe(B);
    expect(detail.members.map((item) => item.id)).toEqual([B, A]);
    expect(page.indexOf("| Second task |")).toBeGreaterThan(-1);
    expect(page.indexOf("| Second task |")).toBeLessThan(page.indexOf("| First task |"));
  });
});

describe("upsertEpic keeps what an envelope does not own", () => {
  const temporaryRepository = useTemporaryRepositories();
  const stamp = { createdAt: "2026-09-24T04:00:00Z", updatedAt: "2026-09-24T04:00:00Z" };

  it("keeps the original createdAt and the run order when the envelope resends the epic without an order", async () => {
    const root = await temporaryRepository();
    const first = validateEpic(
      buildEpic({
        id: "kept-epic",
        title: "Epic",
        goal: "Goal",
        order: ["20260924-040000-a", "20260924-040001-b"],
        ...stamp,
      }),
    );
    await upsertEpic(root, first);

    const withoutOrder = Object.fromEntries(Object.entries(first).filter(([key]) => key !== "order"));
    await upsertEpic(
      root,
      validateEpic({
        ...withoutOrder,
        goal: "New goal",
        createdAt: "2026-10-01T00:00:00Z",
        updatedAt: "2026-10-01T00:00:00Z",
      }),
    );

    const stored = JSON.parse(await readFile(join(root, ".harnix", "epics", "kept-epic", "epic.json"), "utf8"));
    expect(stored).toMatchObject({
      goal: "New goal",
      createdAt: stamp.createdAt,
      updatedAt: "2026-10-01T00:00:00Z",
      order: first.order,
    });
  });

  it("lets an envelope that names an order replace the stored one", async () => {
    const root = await temporaryRepository();
    const first = validateEpic(
      buildEpic({ id: "reorder-epic", title: "Epic", goal: "Goal", order: ["20260924-040000-a"], ...stamp }),
    );
    await upsertEpic(root, first);
    await upsertEpic(root, validateEpic({ ...first, order: ["20260924-040001-b"] }));

    const stored = JSON.parse(await readFile(join(root, ".harnix", "epics", "reorder-epic", "epic.json"), "utf8"));
    expect(stored.order).toEqual(["20260924-040001-b"]);
  });
});
