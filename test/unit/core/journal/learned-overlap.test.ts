import { describe, expect, it } from "vitest";

import { learnedOverlaps, OVERLAP_THRESHOLD } from "src/core/journal/learned-overlap.js";

const rules = [
  { id: "rule-clock", paths: [], statement: "Luôn tiêm đồng hồ vào test để kết quả chạy ổn định" },
  { id: "rule-other", paths: ["src"], statement: "Không ghi file ngoài thư mục .harnix khi chạy hook" },
];

describe("learnedOverlaps", () => {
  it("lists a promoted rule that covers at least 60% of the note's words, ignoring accents and case", () => {
    const found = learnedOverlaps(rules, "luon tiem dong ho vao test de ket qua on dinh hon");

    expect(OVERLAP_THRESHOLD).toBe(0.6);
    expect(found).toEqual([{ id: "rule-clock", score: expect.any(Number) }]);
    expect(found[0]?.score).toBeGreaterThanOrEqual(0.6);
  });

  it("puts the closest rule first and orders equal scores by id", () => {
    const note = "tiem dong ho vao test giup ket qua on dinh";
    const rule = (id: string, statement: string) => ({ id, paths: [], statement });
    const close = rule("c-close", note);
    const partial = "tiem dong ho vao test giup ket noi mang";
    const found = learnedOverlaps([rule("b-part", partial), rule("a-part", partial), close], note);
    expect(found.map((item) => item.id)).toEqual(["c-close", "a-part", "b-part"]);
  });

  it("returns nothing for an unrelated note or an empty one", () => {
    expect(learnedOverlaps(rules, "Kiểm tra giấy phép của thư viện trước khi thêm phụ thuộc mới")).toEqual([]);
    expect(learnedOverlaps(rules, "")).toEqual([]);
    expect(learnedOverlaps([], "Luôn tiêm đồng hồ vào test")).toEqual([]);
  });
});
