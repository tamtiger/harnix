# Implementation Plan: Thêm công cụ harnix tool find-polluter

## Execution Slices

### Slice 1: RED — test trước
- [x] Viết `test/unit/core/tools/find-polluter.test.ts` (dùng `test/support/tool-run.ts`) cho ac-2 đến ac-6 và ac-1 qua `registry.test.ts`; chạy thấy đỏ vì tool chưa tồn tại.

### Slice 2: GREEN — lõi tool
- [x] [chk-polluter-tool] Tạo `src/core/tools/find-polluter.ts` theo khuôn `with-server.ts:45-93`, đăng ký ở `registry.ts`; lstat đường dẫn trước khi chạy (đã tồn tại thì `already-exists`), chạy tuần tự từng file bằng `context.runProcess`, lstat lại sau mỗi lần chạy, dừng ở file đầu tiên làm đường dẫn xuất hiện, timeout mỗi file, tối đa 200 file, từ chối đường dẫn ngoài cwd. Test slice 1 xanh.

### Slice 3: Exercise bản build thật
- [x] [chk-exercise-polluter] Tạo `scripts/exercise-find-polluter.mjs` theo `scripts/exercise-tool.mjs` và `scripts/exercise-knowledge.mjs`: repo tạm có ba script test giả (một cái ghi file), chạy `dist` thật cho các trường hợp polluter, không polluter, đã tồn tại, thoát cwd, quá timeout; thoát 0 khi tất cả đúng.

### Slice 4: Bề mặt công khai, tài liệu, version
- [x] [chk-gates] Thêm tool vào `scripts/audit/catalog.mjs` và `scripts/smoke-tarball.mjs`; thêm một dòng tham chiếu trong `src/skills/harnix-flaky-test` (nằm dưới trần token); cập nhật README, AGENTS.md, `docs/HARNIX_PRD.md`, CHANGELOG; `pnpm version:sync 2.46.6` (task đơn lẻ); `pnpm selfhost:sync` nếu template workflow đổi.

### Slice 5: Cổng đầy đủ
- [x] [check-lint] `pnpm run format` rồi `pnpm run lint` xanh.
- [x] [check-typecheck] `pnpm run typecheck` xanh.
- [x] [check-suite] `pnpm run test` xanh (có coverage; không hạ ngưỡng).

## Patterns to Mirror
- `src/core/tools/with-server.ts:45-93`: định nghĩa tool nhận lệnh sau `--`, `intOption`, `ToolUsageError`, `redactText`, `timeoutMs` toàn tool.
- `src/core/tools/knowledge.ts` và `test/unit/core/tools/knowledge.test.ts`: tool có kiểm đường dẫn trong cwd và test dùng `test/support/tool-run.ts`.
- `scripts/exercise-knowledge.mjs`: cấu trúc script exercise chạy bản build trong repo tạm.

## NOT Building
- Bisect nhị phân, tìm cặp test tương tác, chạy song song.
- Xoá hay dọn đường dẫn bị ô nhiễm.
- Tự dò lệnh test của dự án.
- Lệnh public mới hay cờ workflow mới (chỉ thêm một tool vào `harnix tool`).

## Guardrails & Invariants
- Tool không ghi gì vào đường dẫn `--check`; chỉ lstat.
- `src/core/tools` không import `node:child_process`, `node:net`, `fetch` (`test/workflow/architecture.test.ts`).
- Không nâng trần token của `token-budgets.json` và không tái tạo `behavior-snapshot.golden.json` để một thay đổi qua test.
- Duy trì tính tương thích ngược của mọi tool hiện có và của `harnix tool` không tham số.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-lint | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-typecheck | `pnpm run typecheck` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | chk-polluter-tool | `pnpm exec vitest run test/unit/core/tools/find-polluter.test.ts test/unit/core/tools/registry.test.ts` | focused |
| ac-1, ac-5, ac-6, ac-7 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | chk-exercise-polluter | `node scripts/exercise-find-polluter.mjs` | focused |
