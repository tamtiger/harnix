import { describe, expect, it } from "vitest";

import { suggestSkillsFromRules } from "src/core/journal/learned-skill-suggestions.js";

const rule = (id: string, statement: string, paths: string[] = []) => ({ id, paths, statement });

describe("suggestSkillsFromRules", () => {
  it("suggests one skill for three or more rules that share a path scope, listing their ids in evolvedFrom", () => {
    const found = suggestSkillsFromRules([
      rule("r-b", "Chạy test của vùng này trước", ["src/core"]),
      rule("r-a", "Đọc lịch sử lỗi của vùng này", ["src/core"]),
      rule("r-c", "Không đổi thứ tự tham số", ["src/core"]),
      rule("r-d", "Một luật ở nơi khác", ["docs"]),
    ]);

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ kind: "skill", evolvedFrom: ["r-a", "r-b", "r-c"], tasks: 3 });
    expect(found[0]?.draft).toContain("r-a");
  });

  it("falls back to a shared keyword when rules carry no paths, and needs three of them", () => {
    const keyword = suggestSkillsFromRules([
      rule("k-1", "Kiểm tra migration trước khi chạy"),
      rule("k-2", "Luôn sao lưu trước migration"),
      rule("k-3", "Đặt tên migration theo ngày"),
    ]);
    expect(keyword[0]?.evolvedFrom).toEqual(["k-1", "k-2", "k-3"]);

    expect(suggestSkillsFromRules([rule("k-1", "Kiểm tra migration"), rule("k-2", "Sao lưu migration")])).toEqual([]);
    expect(suggestSkillsFromRules([])).toEqual([]);
  });

  it("uses a rule in one suggestion only", () => {
    const found = suggestSkillsFromRules([
      rule("p-1", "Kiểm tra migration một", ["db"]),
      rule("p-2", "Kiểm tra migration hai", ["db"]),
      rule("p-3", "Kiểm tra migration ba", ["db"]),
    ]);

    expect(found).toHaveLength(1);
    expect(found[0]?.shape).toContain("path scope");
  });
});
