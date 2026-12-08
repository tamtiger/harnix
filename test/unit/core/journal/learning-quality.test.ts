import { describe, expect, it } from "vitest";

import {
  MIN_LEARNING_CHARACTERS,
  isLocationOnly,
  isProcessNote,
  isTaskSpecific,
  lowValueReason,
} from "src/core/journal/learning-quality.js";

describe("lowValueReason", () => {
  it("rejects a statement shorter than the minimum, counting characters not bytes", () => {
    expect(lowValueReason("Dùng builder")).toBe("too-short");
    expect(lowValueReason("   ngắn   ")).toBe("too-short");
    expect(lowValueReason("x".repeat(MIN_LEARNING_CHARACTERS - 1))).toBe("too-short");
  });

  it("rejects a statement made only of filler or test words", () => {
    const filler = "test ".repeat(12).trim();

    expect(filler.length).toBeGreaterThanOrEqual(MIN_LEARNING_CHARACTERS);
    expect(lowValueReason(filler)).toBe("test-string");
    expect(lowValueReason("Lorem ipsum dummy placeholder sample test foo bar baz 123")).toBe("test-string");
    expect(lowValueReason("a".repeat(MIN_LEARNING_CHARACTERS))).toBe("test-string");
  });

  it("rejects a label with fewer than four words even when it is long enough (UI text, path or identifier)", () => {
    expect(lowValueReason("src/core/workflow/preflight-quieting-helper.ts")).toBe("label-only");
    expect(lowValueReason("SubmitCustomerOrderConfirmationButtonLabel")).toBe("label-only");
    expect(lowValueReason("Luôn chạy test:gates trước khi vào verifying")).toBeUndefined();
  });

  it("keeps real lessons, including unaccented Vietnamese and ones that start with a filler word", () => {
    expect(lowValueReason("Tests that read the real clock are flaky on slow Windows runners.")).toBeUndefined();
    expect(
      lowValueReason("Ghi learned.md la doc-sua-ghi khong co khoa nen hai lenh dong thoi co the mat khoi"),
    ).toBeUndefined();
    expect(lowValueReason("Check-suite là bản nháp; phải bổ sung check tập trung cho từng tiêu chí.")).toBeUndefined();
  });
});

describe("isTaskSpecific", () => {
  it("is true for a statement that names a task id", () => {
    expect(isTaskSpecific("Task 20261013-095413-learning-capture-quality bị chặn bởi lỗi lock")).toBe(true);
  });

  it("is false for a general statement", () => {
    expect(isTaskSpecific("Luôn chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm")).toBe(false);
  });
});

describe("isProcessNote", () => {
  it("flags tripwire, mitigation, stop condition and version bump notes", () => {
    expect(isProcessNote("Hint dài. Tripwire: một thông điệp có hai dòng Gợi ý")).toBe(true);
    expect(isProcessNote("Mitigation: bảng chỉ nối khi chưa có marker")).toBe(true);
    expect(isProcessNote("Stop condition: nếu golden đổi thì dừng lại và replan")).toBe(true);
    expect(isProcessNote("Bump patch 2.41.9 và CHANGELOG khi hoàn tất")).toBe(true);
  });

  it("keeps a rule that only mentions the changelog", () => {
    expect(isProcessNote("Luôn cập nhật CHANGELOG khi phát hành bản mới của gói")).toBe(false);
  });

  it("keeps a reusable lesson", () => {
    expect(isProcessNote("Luôn chạy test:gates trước khi vào verifying để bắt lỗi hợp đồng sớm")).toBe(false);
  });
});

describe("isLocationOnly", () => {
  it("flags a note that only says where something is, in Vietnamese and English", () => {
    expect(isLocationOnly("Hàm tính digest nằm ở src/core/verification/input-digest.ts")).toBe(true);
    expect(isLocationOnly("The retry helper is located in src/utils/retry.ts")).toBe(true);
    expect(isLocationOnly("Logic chọn skill được định nghĩa tại src/skills/catalog.ts")).toBe(true);
  });

  it("flags a bare list of paths and commands", () => {
    expect(isLocationOnly("src/a.ts src/b.ts test/a.test.ts pnpm test --run")).toBe(true);
  });

  it("keeps a real rule, even when it names a path or a location", () => {
    expect(isLocationOnly("Khi sửa src/core/workflow/save.ts, luôn chạy test:workflow trước")).toBe(false);
    expect(isLocationOnly("Never import from src/commands inside src/core; the helper lives in src/utils")).toBe(false);
    expect(isLocationOnly("Always check the digest because it lives in src/core/verification")).toBe(false);
    expect(isLocationOnly("Dùng builder để tạo task record trong mọi test của dự án")).toBe(false);
    expect(isLocationOnly("")).toBe(false);
  });
});
