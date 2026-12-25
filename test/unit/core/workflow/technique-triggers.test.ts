import { describe, expect, it } from "vitest";

import { foldText, matchSkills, matchTechniques, TECHNIQUE_TRIGGERS } from "src/core/workflow/technique-triggers.js";
import { canonicalSkills } from "src/skills/catalog.js";

describe("matchTechniques", () => {
  it.each([
    ["prisma/migrations/001.sql", "harnix-migration-safety"],
    ["chặn path traversal", "harnix-security-lens"],
    ["authentication flow", "harnix-security-lens"],
    ["xem lại kiến trúc", "harnix-arch-review"],
    ["cho phép upload ảnh đại diện", "harnix-security-lens"],
    ["test này không ổn định trên CI", "harnix-flaky-test"],
    ["đổi cấu trúc bảng đơn hàng", "harnix-migration-safety"],
    ["thêm cột mới vào schema bảng đơn hàng", "harnix-migration-safety"],
    ["sửa lỗi làm tròn, giữ nguyên hành vi còn lại", "harnix-bugfix-preserve"],
  ])("reads %s as %s", (text, skill) => {
    expect(matchTechniques(text)).toEqual([skill]);
  });

  it.each([
    "Đổi kiểu hiển thị cột ngày trên bảng báo cáo",
    "Đổi định dạng ngày trên trang chủ",
    "Kiểm tra sai số của bộ đo nhiệt độ",
    "Review giao diện đăng nhập nhanh",
    "Timing của banner quảng cáo",
    "Hiển thị giá trị gap giữa hai cột",
  ])("finds nothing in the unrelated request %s", (text) => {
    expect(matchSkills(text)).toEqual([]);
  });

  it("ignores words that only contain a trigger", () => {
    expect(matchTechniques("author search schema research")).toEqual([]);
    expect(matchSkills("thêm nút xuất báo cáo")).toEqual([]);
  });

  it("names only skills that exist and folds accents, đ included", () => {
    const names = new Set(canonicalSkills.map((skill) => skill.name));
    for (const [skill] of TECHNIQUE_TRIGGERS) expect(names).toContain(skill);
    expect(foldText("Đỏ, Đánh Đổi")).toBe("do, danh doi");
  });
});
