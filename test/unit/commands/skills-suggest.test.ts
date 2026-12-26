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

describe("suggestSkills: research", () => {
  it("puts harnix-research first for at least 7 of 8 requests to look something up, most without the word", () => {
    const requests = [
      "Tìm hiểu giúp tôi nên dùng thư viện nào để đọc file CSV vài GB trong Node.js hiện nay",
      "Kiểm tra trên mạng xem Node.js 20 còn được hỗ trợ tới khi nào",
      "So sánh các thư viện biểu đồ JavaScript hiện nay, cái nào hợp với dự án của tôi?",
      "Tra xem phiên bản mới nhất của thư viện này có breaking change gì không.",
      "Khảo sát các cách xác thực OAuth2 phổ biến và ưu nhược điểm của từng cách.",
      "Tìm trên mạng xem giá và gói dịch vụ của các nhà cung cấp vector database hiện nay.",
      "Tra cứu tài liệu chính thức xem framework này hỗ trợ Node 22 chưa.",
      "Nghiên cứu xem giấy phép MIT và Apache 2.0 khác nhau thế nào.",
    ];
    const missed = requests.filter((query) => suggestSkills(query).suggestions[0]?.name !== "harnix-research");
    expect(missed.length, JSON.stringify(missed)).toBeLessThanOrEqual(1);
  });

  it.each([
    "Hàm parseConfig trong src/config.ts làm gì, gọi những hàm nào?",
    "Tìm chỗ nào trong repo đang gọi hàm sendEmail và sửa tham số cho đúng.",
    "Giải thích luồng xử lý request từ controller đến repository trong dự án này.",
    "Sửa bug: đơn hàng âm tiền khi áp mã giảm giá hai lần.",
  ])("does not name it for work inside the repository: %s", (query) => {
    expect(suggestSkills(query).suggestions.map(({ name }) => name)).not.toContain("harnix-research");
  });
});
