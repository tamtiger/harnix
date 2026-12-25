import { describe, expect, it } from "vitest";
import { suggestSkills } from "src/commands/skills-suggest.js";

describe("suggestSkills", () => {
  it("suggests technique skill for flaky test keywords", () => {
    const result = suggestSkills("flaky test race condition");
    expect(result.generator).toBe("harnix");
    expect(result.schemaVersion).toBe(1);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0]?.name).toBe("harnix-flaky-test");
  });

  it("suggests migration safety for schema evolution keywords", () => {
    const result = suggestSkills("zero downtime database schema migration");
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0]?.name).toBe("harnix-migration-safety");
  });

  it("suggests security lens for path traversal or injection", () => {
    const result = suggestSkills("path traversal symlink escape shell injection");
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0]?.name).toBe("harnix-security-lens");
  });

  // The 18 requests of the third real run, 12 in Vietnamese and 6 in English, with the skill each one needs.
  const REQUESTS: [skill: string, query: string][] = [
    ["flaky-test", "test lúc xanh lúc đỏ"],
    ["flaky-test", "test luc xanh luc do"],
    ["security-lens", "thêm API tải file theo tên người dùng gửi"],
    ["migration-safety", "đổi định dạng dữ liệu đang lưu"],
    ["exercise", "chạy thật API và chứng minh nó đúng"],
    ["arch-review", "đánh giá kiến trúc hệ thống"],
    ["debug", "báo cáo ra sai tổng tìm nguyên nhân"],
    ["review", "review giúp diff này"],
    ["research", "nghiên cứu nên dùng thư viện nào"],
    ["bugfix-preserve", "sửa lỗi mà không làm hỏng chỗ khác"],
    ["verification-gap", "test còn thiếu trường hợp nào"],
    ["sequential-thinking", "phân tích đánh đổi khi tái cấu trúc"],
    ["flaky-test", "intermittent test failure"],
    ["security-lens", "download file by user supplied name"],
    ["migration-safety", "change stored data format keep old records"],
    ["exercise", "prove the API works by running it"],
    ["arch-review", "review system architecture estimate"],
    ["debug", "wrong total find root cause"],
  ];

  it("ranks the needed skill first for at least 16 of the 18 measured requests", () => {
    const missed = REQUESTS.filter(([skill, query]) => suggestSkills(query).suggestions[0]?.name !== `harnix-${skill}`);
    expect(missed.length, JSON.stringify(missed)).toBeLessThanOrEqual(2);
  });

  it.each([
    "thêm nút xuất báo cáo",
    "đổi màu tiêu đề trang chủ",
    "thêm cột ghi chú vào bảng",
    "rename the company logo",
  ])("suggests nothing for the unrelated request %s", (query) => {
    expect(suggestSkills(query).suggestions).toEqual([]);
  });

  it("suggests skill based on references like dotnet-microservices", () => {
    const result = suggestSkills("dotnet microservices kafka outbox");
    expect(result.suggestions.length).toBeGreaterThan(0);
    const names = result.suggestions.map((s) => s.name);
    expect(names).toContain("harnix-implement");
  });
});
