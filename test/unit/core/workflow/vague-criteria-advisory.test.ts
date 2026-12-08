import { describe, expect, it } from "vitest";

import { vagueCriteriaAdvisories } from "src/core/workflow/vague-criteria-advisory.js";
import { buildCriterion, buildTaskV3 } from "test/support/builders.js";

const task = (...texts: string[]) =>
  buildTaskV3({ acceptanceCriteria: texts.map((text, index) => buildCriterion({ id: `ac-${index + 1}`, text })) });

describe("vagueCriteriaAdvisories", () => {
  it("lists the criteria that use a vague word without any command, number or path", () => {
    const found = vagueCriteriaAdvisories(
      task("Mã sạch hơn và tốt hơn", "The output is better", "Chạy `pnpm test` xanh"),
    );

    expect(found).toHaveLength(1);
    expect(found[0]).toContain("ac-1, ac-2");
    expect(found[0]).not.toContain("ac-3");
    expect(found[0]).toContain("harnix skill harnix-plan --reference ready-review");
  });

  it("does not flag a vague word that sits beside a command, a number or a path", () => {
    expect(
      vagueCriteriaAdvisories(
        task("Nhanh hơn: dưới 200 ms", "Cleaner output in src/core/a.ts", "Better errors, checked by `pnpm test`"),
      ),
    ).toEqual([]);
  });

  it("stays silent when no criterion uses a vague word", () => {
    expect(vagueCriteriaAdvisories(task("Lệnh trả mã thoát 0", "The file lists three entries"))).toEqual([]);
  });

  it("skips waived criteria", () => {
    const waived = buildTaskV3({
      acceptanceCriteria: [buildCriterion({ id: "ac-1", text: "Better and cleaner", status: "waived" })],
    });

    expect(vagueCriteriaAdvisories(waived)).toEqual([]);
  });
});
