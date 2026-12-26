# Implementation Plan: Workflow báo ngay input sai thay vì bỏ qua im lặng

## Execution Slices

- [x] [chk-batch] Slice 1 (ac-1, ac-2): RED rồi GREEN: `batch-validate.ts` khai báo trường hợp lệ cho từng loại phần tử và thêm `cwd`; `batch-apply.ts` chuyển `cwd` qua cùng kiểm tra với `--set-check`
- [x] [chk-input] Slice 2 (ac-3, ac-4, ac-5): RED rồi GREEN: một hàm nhắc dùng chung cho `--set-check`, `--with-check`, `--batch`; chỉ in ra stderr, không đổi exit code hay TaskRecord
- [x] [chk-archive] Slice 3 (ac-6, ac-7): RED rồi GREEN: `harnix archive --task <id>` dùng lại đường cất và khôi phục hiện có, mặc định chỉ xem trước
- [x] [check-suite] Slice 4 (ac-1 đến ac-7): Cập nhật `--schema`, cookbook, `docs/HARNIX_WORKFLOW.md`, PRD, CHANGELOG bằng `pnpm version:sync 3.2.0-dev.2`, `pnpm selfhost:sync`; chạy suite, lint, typecheck

## NOT Building

- Không tách `--input` theo dấu `+` vì `+page.svelte` là tên file hợp lệ
- Không từ chối glob khớp 0 file: khi lập kế hoạch, file test thường chưa có
- Không thêm lệnh xóa task: dữ liệu task thuộc người dùng
- Không đổi cách bộ ngắt mạch đếm crash (exit 134): crash cũng có thể là lỗi thật, cần người dùng quyết định riêng

## Guardrails & Invariants

- Phiên bản của member này: 3.2.0-dev.2, chỉ tăng một lần.
- Mọi file `src/` tối đa 300 dòng mã; lệnh con chỉ qua `src/utils/tool-process.ts`.
- Không commit khi chưa được duyệt.

## Verification Matrix

| Criterion | Check ID | Command |
|---|---|---|
| ac-1 | chk-batch | pnpm exec vitest run test/unit/core/workflow/batch.test.ts test/unit/core/workflow/batch-apply.test.ts test/unit/core/workflow/batch-validate.test.ts |
| ac-2 | chk-batch | pnpm exec vitest run test/unit/core/workflow/batch.test.ts test/unit/core/workflow/batch-apply.test.ts test/unit/core/workflow/batch-validate.test.ts |
| ac-3 | chk-input | pnpm exec vitest run test/unit/core/workflow test/unit/commands/workflow-handlers.test.ts |
| ac-4 | chk-input | pnpm exec vitest run test/unit/core/workflow test/unit/commands/workflow-handlers.test.ts |
| ac-5 | chk-input | pnpm exec vitest run test/unit/core/workflow test/unit/commands/workflow-handlers.test.ts |
| ac-6 | chk-archive | pnpm exec vitest run test/unit/commands test/unit/core/tasks test/integration/commands |
| ac-7 | chk-archive | pnpm exec vitest run test/unit/commands test/unit/core/tasks test/integration/commands |
| tất cả | check-suite, chk-lint, chk-types | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` |
