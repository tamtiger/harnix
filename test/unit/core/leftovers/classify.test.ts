import { describe, expect, it } from "vitest";

import { MAX_ITEM_CHARACTERS, classifyRisk, presentText, taskLeftovers } from "src/core/leftovers/classify.js";
import { buildCheck, buildCompletedTaskV3, buildEvidence, buildTaskV1, buildTaskV3 } from "test/support/builders.js";

const risk = (id: string, text: string) => ({ id, text, severity: "low" as const });

describe("classifyRisk", () => {
  it.each([
    ["Còn nợ: chạy lại trên macOS", "owed"],
    ["  CÒN NỢ : chạy lại trên macOS", "owed"],
    ["Co\u0300n no\u031B\u0323: chuỗi tách dấu", "owed"],
    ["owed: rerun on macOS", "owed"],
    ["Người dùng còn nợ: một câu có chữ đó ở giữa", "other"],
    ["Hook chưa được kiểm trên Kiro thật", "maybeOwed"],
    ["The adapter was not yet tested on Linux", "maybeOwed"],
    ["Tripwire: chạy lại khi hook chưa kiểm được", "other"],
    ["Dấu hiệu nên dừng: chưa có phiên nào gọi lệnh", "other"],
    ["Cache có thể lớn dần theo thời gian", "other"],
  ])("reads %j as %s", (text, kind) => {
    expect(classifyRisk(text)).toBe(kind);
  });
});

describe("presentText", () => {
  it("masks secrets and machine paths, joins lines and cuts long text", () => {
    const shown = presentText(`Còn nợ: xem C:\\Users\\someone\\app\nvới password=hunter2hunter2 ${"x".repeat(600)}`);

    expect(shown).not.toContain("someone");
    expect(shown).not.toContain("hunter2");
    expect(shown).not.toContain("\n");
    expect(Array.from(shown)).toHaveLength(MAX_ITEM_CHARACTERS);
    expect(shown.endsWith("…")).toBe(true);
  });
});

describe("taskLeftovers", () => {
  it("lists an unfinished task by itself, without the risks it may still resolve", () => {
    const task = buildTaskV3({ residualRisks: [risk("r-1", "Còn nợ: viết tài liệu")] });

    expect(taskLeftovers(task)).toMatchObject({ open: { id: task.id, status: task.status }, owed: [], otherRisks: 0 });
  });

  it("sorts the risks of a completed task and counts the ones it does not list", () => {
    const task = buildCompletedTaskV3({
      residualRisks: [
        risk("r-1", "Còn nợ: viết tài liệu"),
        risk("r-2", "Chưa chạy trên macOS"),
        risk("r-3", "Tripwire: cache lớn"),
      ],
    });
    const found = taskLeftovers(task);

    expect(found.open).toBeUndefined();
    expect(found.owed).toEqual([{ ref: `${task.id}/r-1`, text: "Còn nợ: viết tài liệu", date: task.completedAt }]);
    expect(found.maybeOwed.map((item) => item.ref)).toEqual([`${task.id}/r-2`]);
    expect(found.otherRisks).toBe(1);
  });

  it("leaves nothing behind for a cancelled task and reads a version 1 record without risks", () => {
    const cancelled = {
      ...buildCompletedTaskV3({ residualRisks: [risk("r-1", "Còn nợ: viết tài liệu")] }),
      status: "cancelled" as const,
    };

    expect(taskLeftovers(cancelled)).toEqual({ owed: [], maybeOwed: [], unproven: [], otherRisks: 0 });
    expect(taskLeftovers(buildTaskV1({ status: "completed" })).owed).toEqual([]);
  });

  it("names a required check whose latest evidence is weaker than a real pass, and only that one", () => {
    const check = (id: string, required = true) => buildCheck({ id, required, description: `Check ${id}` });
    const evidence = (checkId: string | undefined, summary: string, result: "pass" | "skipped" = "pass") => {
      const item = buildEvidence({ id: `ev-${checkId}-${summary.length}`, summary, result });
      const { checkId: ignored, ...withoutCheck } = item;
      void ignored;
      return checkId === undefined ? withoutCheck : { ...withoutCheck, checkId };
    };
    const task = buildCompletedTaskV3({
      validationPlan: [
        check("skip"),
        check("part"),
        check("code"),
        check("fixed"),
        check("full"),
        check("soft", false),
      ],
      evidence: [
        evidence("skip", "no device", "skipped"),
        evidence("part", "mode: partial, no Kiro"),
        evidence("code", "Mode: CODE-ONLY"),
        evidence("fixed", "mode: partial"),
        evidence("fixed", "mode: full, real run"),
        evidence("full", "ran in partial mode: fine"),
        evidence("soft", "mode: partial"),
        evidence(undefined, "Replan recorded by the workflow", "skipped"),
      ],
    });

    expect(taskLeftovers(task).unproven.map(({ ref, reason }) => [ref.split("/")[1], reason])).toEqual([
      ["skip", "skipped"],
      ["part", "partial"],
      ["code", "code-only"],
    ]);
    expect(taskLeftovers(task).unproven[0]?.text).toBe("Check skip: no device");
  });
});
