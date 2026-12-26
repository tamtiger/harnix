# Implementation Plan: Tool đọc đúng OpenCode mới, thấy server localhost và lấy được trường JSON

## Execution Slices

- [x] [chk-opencode] Slice 1 (ac-1, ac-2, ac-3): RED rồi GREEN: `src/core/tools/session/opencode.ts` chọn bố cục theo bảng có thật; bố cục mới đọc `session_v2`, `session_message`, `session_part`; hợp hai bố cục theo id, ưu tiên bản mới (trên máy thật 75 id nằm ở cả hai). Fixture là DB tạm tự tạo
- [x] [chk-opencode] Slice 2 (ac-4): RED rồi GREEN: `scripts/audit/adapters/opencode.mjs` cùng quy tắc; `scripts/audit` không thêm API ghi, tiến trình hay mạng
- [x] [chk-server] Slice 3 (ac-5, ac-6): RED rồi GREEN: `src/utils/tool-port.ts` thử `127.0.0.1` và `::1`, chỉ địa chỉ của máy này; máy không có IPv6 vẫn trả lời như cũ; `with-server` và `port-who` dùng chung
- [x] [chk-peek] Slice 4 (ac-7, ac-8, ac-9): RED rồi GREEN: `src/core/tools/peek.ts` thêm `--select` và nguồn `-` (stdin có trần kích thước); test nêu tên cho stdin rỗng, JSON hỏng, khóa có dấu chấm, chỉ số ngoài mảng, file quá 1 MB và giá trị giống secret
- [x] [chk-exercise] Slice 5 (ac-1, ac-5, ac-7, ac-8): build rồi chạy thật ba tool; kho OpenCode của máy chỉ được đọc và chỉ ghi lại số đếm
- [x] [check-suite] Slice 6 (ac-1 đến ac-9): Cập nhật `references/tools.md`, README, PRD, CHANGELOG bằng `pnpm version:sync 3.2.0-dev.1`; chạy suite, lint, typecheck

## NOT Building

- Không đọc bảng nào của OpenCode ngoài session, message và part (kho đó chứa cả token đăng nhập)
- Không thêm ngôn ngữ truy vấn kiểu jq: chỉ đường dẫn trường, chỉ số mảng và `[]`
- Không đọc SQLite hay PDF bằng `peek`

## Guardrails & Invariants

- Phiên bản của member này: 3.2.0-dev.1, chỉ tăng một lần.
- Mọi file `src/` tối đa 300 dòng mã; lệnh con chỉ qua `src/utils/tool-process.ts`.
- Không commit khi chưa được duyệt.

## Verification Matrix

| Criterion | Check ID | Command |
|---|---|---|
| ac-1 | chk-opencode | pnpm exec vitest run test/unit/core/tools/session test/unit/core/tools/session-report.test.ts test/workflow/audit |
| ac-2 | chk-opencode | pnpm exec vitest run test/unit/core/tools/session test/unit/core/tools/session-report.test.ts test/workflow/audit |
| ac-3 | chk-opencode | pnpm exec vitest run test/unit/core/tools/session test/unit/core/tools/session-report.test.ts test/workflow/audit |
| ac-4 | chk-opencode | pnpm exec vitest run test/unit/core/tools/session test/unit/core/tools/session-report.test.ts test/workflow/audit |
| ac-5 | chk-server | pnpm exec vitest run test/unit/utils/tool-port.test.ts test/unit/core/tools/with-server.test.ts test/unit/core/tools/port-who.test.ts |
| ac-6 | chk-server | pnpm exec vitest run test/unit/utils/tool-port.test.ts test/unit/core/tools/with-server.test.ts test/unit/core/tools/port-who.test.ts |
| ac-7 | chk-peek | pnpm exec vitest run test/unit/core/tools/peek.test.ts test/unit/core/tools/registry.test.ts test/unit/core/tools/help.test.ts |
| ac-8 | chk-peek | pnpm exec vitest run test/unit/core/tools/peek.test.ts test/unit/core/tools/registry.test.ts test/unit/core/tools/help.test.ts |
| ac-9 | chk-peek | pnpm exec vitest run test/unit/core/tools/peek.test.ts test/unit/core/tools/registry.test.ts test/unit/core/tools/help.test.ts |
| ac-1, ac-5, ac-7, ac-8 | chk-exercise | chạy tay, ghi bằng --evidence |
| tất cả | check-suite, chk-lint, chk-types | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` |
