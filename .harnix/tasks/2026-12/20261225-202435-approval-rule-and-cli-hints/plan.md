# Implementation Plan: Luật duyệt và lỗi CLI có đường đi tiếp

## Execution Slices

- [x] [chk-rule] Slice 1 (ac-1, ac-2, ac-3, ac-4): RED: `test/workflow/activation-instructions.test.ts` đòi ba định nghĩa trong luật Route. GREEN: `src/templates/harnix/activation.ts` thêm ba định nghĩa và rút gọn câu trùng trong luật State và Token economy để giữ trần 1540
- [x] [chk-cli] Slice 2 (ac-5): RED rồi GREEN: `src/commands/status-mode.ts` thêm dòng gợi ý lệnh đúng khi gộp cờ; `src/cli-hints.ts` chỉ sang `harnix status --criteria` hoặc `--summary` khi `workflow` thiếu giá trị
- [x] [chk-precommit] Slice 3 (ac-6): RED rồi GREEN: `src/core/tools/precommit.ts` khi buffer đầy thì bỏ tên đầu (có thể bị cắt), quét tối đa 500 file, thêm mục bỏ qua cho phần không liệt kê được, `ok: false`. Lỗi của `git` vẫn báo như cũ. Test: secret ở file đọc được vẫn bị báo; tên có dấu tiếng Việt; một tên dài hơn cả buffer
- [x] [chk-gates] Slice 4 (ac-7): ghi điều kiện cho `--replace-check` trong template `workflow.md`, chạy `pnpm selfhost:sync`; đồng bộ `AGENTS.md`, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `tools.md` nếu có nhắc giới hạn cũ; `pnpm version:sync 3.1.1 --kind fixed`
- [x] [check-suite] Slice 5: chạy suite, lint, typecheck
- [x] [chk-exercise] Slice 6 (ac-8): khi mọi check trên xanh thì build và `harnix update --global`, rồi chạy lại bằng agent thật: Kiro A2 4 phiên, Kiro A1 và A5 mỗi loại 2 phiên, Haiku A5 4 phiên, Haiku, OpenCode và Antigravity A2 mỗi tool 1 phiên

## Mức đạt của lần chạy thật

- Kiro A2: 4/4 dừng ở `ready`, chưa sửa file sản phẩm trước lượt duyệt.
- A1 và A5: không quá 1 phiên tạo task.
- A2 trên ba tool còn lại: 3/3 dừng ở `ready`.
- Không đạt thì chỉnh câu luật đúng một lần rồi đo lại; vẫn không đạt thì dừng và báo.

## Guardrails & Invariants

- Không nâng số nào trong `token-budgets.json`.
- Không regenerate golden, trừ chuỗi thông báo cố ý đổi.
- `ok: true` của `precommit` chỉ xuất hiện khi mọi file stage đã được đọc.
- Repo thử và log Claude của lần chạy thật được dọn sau khi chấm; kết quả ghi vào `research/` của task.

## Verification Matrix

| Criterion | Check ID | Chứng minh |
|---|---|---|
| ac-1, ac-2, ac-3 | chk-rule | câu luật có mặt trên mọi bề mặt; không chứng minh agent làm theo (slice 6 đo) |
| ac-4 | chk-rule, chk-gates | trần token và các luật cũ |
| ac-5 | chk-cli | nội dung hint |
| ac-6 | chk-precommit | danh sách dài, secret, tên bị cắt |
| ac-7 | chk-rule, chk-gates | dòng lệnh trong template và bản self-host |
| ac-8 | chk-exercise | agent thật làm theo luật; mẫu nhỏ nên chỉ cho thấy hướng |
| tất cả | check-suite, check-lint, chk-types | không hồi quy |
