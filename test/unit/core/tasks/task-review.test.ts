import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderTaskReview } from "src/core/tasks/task-review.js";
import { saveTask, saveTaskWithArtifacts, type TaskRecordV3 } from "src/core/tasks/task.js";
import { formatDisplay, systemTimezone } from "src/utils/clock.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { buildCheck, buildCriterion, buildEvidence, buildTaskV3 } from "test/support/builders.js";
import { laterTimestamp, timestamp } from "test/support/tasks-fixtures.js";
import { taskMonth } from "test/support/task-paths.js";

const temporaryRepository = useTemporaryRepositories();

describe("task review lineage", () => {
  it("shows the epic and the task it follows up only when the task has them", async () => {
    const root = await temporaryRepository();
    const linked = buildTaskV3({
      id: "20260916-220100-review-lineage",
      mode: "full",
      epicId: "20260916-210000-the-epic",
      followUpOf: "20260916-220000-review-md",
    });
    const plain = buildTaskV3({ id: "20260916-220200-review-plain", mode: "full" });
    await saveTaskWithArtifacts(root, linked, { prd: "# prd", plan: "# plan" });
    await saveTaskWithArtifacts(root, plain, { prd: "# prd", plan: "# plan" });

    const read = async (id: string) => readFile(join(root, "tasks", taskMonth(id), id, "review.md"), "utf8");

    const withLinks = await read(linked.id);
    expect(withLinks).toContain("- **Epic:** `20260916-210000-the-epic`");
    expect(withLinks).toContain("- **Làm tiếp từ:** `20260916-220000-review-md`");
    const without = await read(plain.id);
    expect(without).not.toContain("**Epic:**");
    expect(without).not.toContain("**Làm tiếp từ:**");
  });
});

describe("task review page", () => {
  it("should_generate_a_plain_review_markdown_file_alongside_task_json_for_direct_review", async () => {
    const root = await temporaryRepository();
    const base = buildTaskV3({
      id: "20260916-220000-review-md",
      title: "Chan brute-force o endpoint login",
      mode: "full",
      status: "in_progress",
      checkpoint: "implementing",
      goal: "Chan brute-force login bang rate limit.",
      nonGoals: ["Khong doi session/token hien tai."],
      acceptanceCriteria: [
        buildCriterion({ id: "ac-a", text: "Lan thu thu 6 bi chan.", status: "met", evidenceIds: ["e1"] }),
        buildCriterion({ id: "ac-b", text: "Reset counter khi thanh cong." }),
      ],
      relevantPaths: ["src/auth/rate-limit.ts"],
      decisions: [{ id: "d1", text: "Dung in-memory counter.", rationale: "Chua co multi-instance deployment." }],
      residualRisks: [{ id: "r1", text: "Khong chia se giua nhieu instance.", severity: "medium" }],
      validationPlan: [
        buildCheck({
          description: "Run tests",
          scope: "full",
          criterionIds: ["ac-a", "ac-b"],
          inputs: ["src/**/*.ts"],
        }),
        buildCheck({
          id: "release-gate",
          description: "Run release gate",
          command: "pnpm test:acceptance",
          scope: "full",
          criterionIds: ["ac-a"],
          inputs: ["src/**/*.ts"],
        }),
      ],
      evidence: [buildEvidence({ id: "e1", recordedAt: timestamp, summary: "GREEN" })],
      createdAt: timestamp,
      updatedAt: "2026-09-16T23:50:00.000Z",
    });

    await saveTask(root, base);
    const reviewPath = join(root, "tasks", taskMonth(base.id), base.id, "review.md");
    const review = await readFile(reviewPath, "utf8");

    expect(review).toContain(base.title);
    expect(review).toContain("in_progress");
    expect(review).toContain(base.goal);
    expect(review).toContain("Khong doi session/token hien tai.");
    expect(review).toContain("ac-a");
    expect(review).toContain("đạt 1/2 tiêu chí");
    expect(review).toContain("ac-b");
    expect(review).toContain("chưa kiểm");
    // No config under this bare root, so the review falls back to the system zone.
    expect(review).toContain(formatDisplay(timestamp, systemTimezone()));
    expect(review).toContain(formatDisplay("2026-09-16T23:50:00.000Z", systemTimezone()));
    expect(review).toContain("## Check");
    expect(review).toContain("`check`");
    expect(review).toContain("`release-gate`");
    expect(review).toContain("GREEN");
    expect(review).toMatch(/release-gate[^\n]*chưa chạy|release-gate[^\n]*not yet run/u);
    expect(review).toContain("- [x] `ac-a` (đạt): Lan thu thu 6 bi chan.");
    expect(review).toContain("- [ ] `ac-b` (chưa kiểm): Reset counter khi thanh cong.");
    expect(review).toMatch(/- \[x\] `check`[^\n]*đạt/u);
    expect(review).toMatch(/- \[ \] `release-gate`[^\n]*(?:chưa chạy|not yet run)/u);
    expect(review).toContain("## Phạm vi đã khai");
    expect(review).toContain("`src/auth/rate-limit.ts`");
    // Verify human-friendly readability without emojis or icons.
    expect(review).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(review).toContain("Dung in-memory counter.");
    expect(review).toContain("Chua co multi-instance deployment.");
    expect(review).toContain("Khong chia se giua nhieu instance.");
    expect(review).toContain("medium");
    expect(review).toContain("GREEN");
    expect(review).not.toContain(root);
    expect(review.startsWith("{")).toBe(false);
  });

  it("should_list_only_the_planning_artifacts_that_actually_exist_on_disk", async () => {
    const root = await temporaryRepository();
    const fullTask = buildTaskV3({
      id: "20260916-234500-review-artifacts-full",
      title: "Full task with prd and plan",
      mode: "full",
      goal: "g",
      acceptanceCriteria: [],
      validationPlan: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await saveTaskWithArtifacts(root, fullTask, { prd: "# prd", plan: "# plan" });
    const fullReview = await readFile(join(root, "tasks", taskMonth(fullTask.id), fullTask.id, "review.md"), "utf8");

    expect(fullReview).toContain("prd.md");
    expect(fullReview).toContain("plan.md");
    expect(fullReview).not.toContain("design.md");

    const liteTask = {
      ...fullTask,
      id: "20260916-234500-review-artifacts-lite",
      mode: "lite" as const,
      title: "Lite task",
    };
    await saveTask(root, liteTask);
    const liteReview = await readFile(join(root, "tasks", taskMonth(liteTask.id), liteTask.id, "review.md"), "utf8");

    expect(liteReview).not.toContain("prd.md");
    expect(liteReview).not.toContain("plan.md");
    expect(liteReview).not.toContain("**Tài liệu:**");
  });

  it("should_omit_decisions_and_residual_risk_sections_when_absent_and_regenerate_on_every_save", async () => {
    const root = await temporaryRepository();
    const minimal = buildTaskV3({
      id: "20260916-220100-review-md-minimal",
      title: "Minimal task",
      goal: "g",
      acceptanceCriteria: [],
      validationPlan: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    await saveTask(root, minimal);
    const reviewPath = join(root, "tasks", taskMonth(minimal.id), minimal.id, "review.md");
    const first = await readFile(reviewPath, "utf8");

    expect(first).not.toContain("## Quyết định");
    expect(first).not.toContain("## Rủi ro");

    const updated = {
      ...minimal,
      status: "ready" as const,
      checkpoint: "ready" as const,
      updatedAt: "2026-09-16T22:02:00.000Z",
    };
    await saveTask(root, updated);
    const second = await readFile(reviewPath, "utf8");

    expect(second).toContain("ready");
    expect(second).not.toBe(first);
  });

  it("should_show_a_verdict_line_right_after_the_header_summarizing_overall_task_state", async () => {
    const root = await temporaryRepository();
    const pending = buildTaskV3({
      id: "20260924-150000-verdict-pending",
      title: "Verdict pending case",
      status: "in_progress",
      checkpoint: "implementing",
      goal: "g",
      acceptanceCriteria: [
        buildCriterion({ id: "a", text: "x", status: "met", evidenceIds: ["e1"] }),
        buildCriterion({ id: "b", text: "y" }),
      ],
      validationPlan: [
        buildCheck({ description: "d", scope: "full", criterionIds: ["a", "b"], inputs: ["src/**/*.ts"] }),
      ],
      evidence: [buildEvidence({ id: "e1", recordedAt: timestamp, summary: "s" })],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await saveTask(root, pending);
    const pendingReview = await readFile(join(root, "tasks", taskMonth(pending.id), pending.id, "review.md"), "utf8");
    const headerEnd = pendingReview.indexOf("## ");
    const verdictLine = pendingReview.slice(0, headerEnd);
    expect(verdictLine).toMatch(/Kết luận.*Chưa xong.*1\/2/u);

    const completed = {
      ...pending,
      id: "20260924-150000-verdict-pass",
      status: "completed" as const,
      checkpoint: "finishing" as const,
      acceptanceCriteria: [
        { id: "a", text: "x", status: "met" as const, evidenceIds: ["e1"] },
        { id: "b", text: "y", status: "met" as const, evidenceIds: ["e1"] },
      ],
      completedAt: laterTimestamp,
      updatedAt: laterTimestamp,
    };
    await saveTask(root, completed);
    const completedReview = await readFile(
      join(root, "tasks", taskMonth(completed.id), completed.id, "review.md"),
      "utf8",
    );
    expect(completedReview.slice(0, completedReview.indexOf("## "))).toMatch(/Kết luận.*Đã xong.*2\/2/u);

    const blocked = {
      ...pending,
      id: "20260924-150000-verdict-blocked",
      status: "blocked" as const,
      checkpoint: "implementing" as const,
      blocker: {
        kind: "external" as const,
        summary: "waiting on vendor",
        nextAction: "poll vendor",
        resumeStatus: "in_progress" as const,
      },
    };
    await saveTask(root, blocked);
    const blockedReview = await readFile(join(root, "tasks", taskMonth(blocked.id), blocked.id, "review.md"), "utf8");
    expect(blockedReview.slice(0, blockedReview.indexOf("## "))).toMatch(
      /Kết luận.*bị chặn.*external[\s\S]*Bước tiếp theo.*poll vendor/u,
    );

    const cancelled = {
      ...pending,
      id: "20260924-150000-verdict-cancelled",
      status: "cancelled" as const,
      checkpoint: "cancelling" as const,
      cancellation: { reason: "no longer needed", authorizedBy: "user" as const },
      cancelledAt: laterTimestamp,
      updatedAt: laterTimestamp,
    };
    await saveTask(root, cancelled);
    const cancelledReview = await readFile(
      join(root, "tasks", taskMonth(cancelled.id), cancelled.id, "review.md"),
      "utf8",
    );
    expect(cancelledReview.slice(0, cancelledReview.indexOf("## "))).toMatch(/Kết luận.*Đã hủy.*no longer needed/u);
  });

  it("should_collapse_repeated_evidence_for_the_same_check_to_its_latest_entry_without_dropping_task_json_history", async () => {
    const root = await temporaryRepository();
    const task = buildTaskV3({
      id: "20260924-150100-evidence-dedupe",
      title: "Evidence dedupe case",
      status: "in_progress",
      checkpoint: "implementing",
      goal: "g",
      acceptanceCriteria: [buildCriterion({ id: "a", text: "x" })],
      validationPlan: [buildCheck({ description: "d", scope: "full", criterionIds: ["a"], inputs: ["src/**/*.ts"] })],
      evidence: [
        buildEvidence({
          id: "e1",
          recordedAt: "2026-09-24T00:00:00.000Z",
          result: "fail",
          exitCode: 1,
          summary: "RED-1",
        }),
        buildEvidence({
          id: "e2",
          recordedAt: "2026-09-24T00:01:00.000Z",
          result: "fail",
          exitCode: 1,
          summary: "RED-2",
        }),
        buildEvidence({ id: "e3", recordedAt: "2026-09-24T00:02:00.000Z", summary: "GREEN" }),
      ],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await saveTask(root, task);
    const reviewPath = join(root, "tasks", taskMonth(task.id), task.id, "review.md");
    const review = await readFile(reviewPath, "utf8");
    const evidenceSection = review.slice(review.indexOf("## Check"));

    expect(evidenceSection).toContain("GREEN");
    expect(evidenceSection).not.toContain("RED-1");
    expect(evidenceSection).not.toContain("RED-2");
    expect(evidenceSection).toMatch(/đã chạy 2 lần trước đó, 2 lần không đạt/u);

    const persisted = JSON.parse(
      await readFile(join(root, "tasks", taskMonth(task.id), task.id, "task.json"), "utf8"),
    ) as {
      evidence: unknown[];
    };
    expect(persisted.evidence).toHaveLength(3);
  });

  const render = (overrides: Partial<TaskRecordV3>): string =>
    renderTaskReview(
      buildTaskV3({
        id: "20260924-150300-page",
        title: "Tên việc",
        goal: "Tên việc.",
        status: "completed",
        checkpoint: "finishing",
        completedAt: timestamp,
        ...overrides,
      }),
      { prd: false, plan: false, design: false },
      systemTimezone(),
    );

  it("never calls a finished task clean while a required check is red, and says who allowed it", () => {
    const page = render({
      acceptanceCriteria: [
        buildCriterion({ id: "a", text: "x", status: "met", evidenceIds: ["e1"] }),
        buildCriterion({ id: "b", text: "y", status: "waived", waiverReason: "không cần nữa" }),
      ],
      validationPlan: [
        buildCheck({ id: "chk", criterionIds: ["a"] }),
        buildCheck({
          id: "suite",
          scope: "full",
          criterionIds: ["a"],
          baseline: { result: "fail", classification: "environment", authorizedBy: "user", scope: "Git trên máy lỗi." },
        }),
      ],
      evidence: [
        buildEvidence({ id: "e1", checkId: "chk" }),
        buildEvidence({ id: "e2", checkId: "suite", result: "fail", exitCode: 1, summary: "RED" }),
        buildEvidence({ id: "e3", checkId: "retired", summary: "OLD" }),
        buildEvidence({ id: "e4", checkId: "retired", result: "skipped", summary: "Đổi kế hoạch" }),
      ],
    });
    const verdict = page.slice(0, page.indexOf("- **ID:**"));
    expect(verdict).toContain("Đã xong nhưng còn 1 check bắt buộc chưa đạt, đạt 1/2 tiêu chí (1 được miễn), 1/2 check");
    expect(verdict).toContain("- `suite`: người dùng cho phép bỏ qua lỗi có sẵn (environment). Git trên máy lỗi.");
    expect(page).toContain("(được miễn): y. Lý do: không cần nữa");
    expect(page).toMatch(/Ghi nhận khác:\n\n- đạt, [^\n]*: OLD\n- \d[^\n]*: Đổi kế hoạch/u);
  });

  it("names the narrow check that proves a criterion, and the suite only when nothing else does", () => {
    const page = render({
      acceptanceCriteria: [buildCriterion({ id: "a", text: "x" }), buildCriterion({ id: "b", text: "y" })],
      validationPlan: [
        buildCheck({ id: "chk", criterionIds: ["a"] }),
        buildCheck({ id: "suite", scope: "full", criterionIds: ["a", "b"] }),
      ],
    });
    expect(page).toMatch(/`a` [^\n]*\n {2}- Kiểm bằng: `chk`\n/u);
    expect(page).toMatch(/`b` [^\n]*\n {2}- Kiểm bằng: `suite`\n/u);
  });

  it("shows the declared command of every check, run, not run or typed by hand", () => {
    const page = render({
      validationPlan: [
        buildCheck({ id: "ran", command: "pnpm test", cwd: "packages/app" }),
        buildCheck({ id: "typed", command: "echo ok" }),
        buildCheck({ id: "waiting", command: "pnpm lint" }),
      ],
      evidence: [
        buildEvidence({ id: "e1", checkId: "ran", summary: "pnpm test — exit 0" }),
        buildEvidence({ id: "e2", checkId: "typed", summary: "all tests pass" }),
      ],
    });
    expect(page).toContain("  - Lệnh: `pnpm test` (trong `packages/app`)\n  - Kết quả: exit 0\n");
    expect(page).toContain("  - Lệnh: `echo ok`\n  - Kết quả: all tests pass\n");
    expect(page).toMatch(/`waiting`[^\n]*chưa chạy\n {2}- Lệnh: `pnpm lint`\n/u);
  });

  it("leaves out a goal that only repeats the title, and puts files after criteria, checks and risks", () => {
    expect(render({})).not.toContain("## Mục tiêu");
    const page = renderTaskReview(
      buildTaskV3({ title: "t", goal: "khác", residualRisks: [{ id: "r", text: "nợ", severity: "low" }] }),
      { prd: true, plan: false, design: false, codeImpact: [{ path: "a.ts", status: "modified" }] },
      systemTimezone(),
    );
    const order = [
      "**Kết luận:**",
      "`prd.md`",
      "## Mục tiêu",
      "## Tiêu chí",
      "## Check",
      "## Rủi ro",
      "## File đã đổi",
    ];
    const at = order.map((text) => page.indexOf(text));
    expect(at).toEqual([...at].sort((left, right) => left - right));
    expect(at).not.toContain(-1);
  });
});
