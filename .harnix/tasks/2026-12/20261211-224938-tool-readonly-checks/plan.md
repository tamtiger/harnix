# Implementation Plan: Nhóm tool phân tích chỉ đọc

## Execution Slices

### Slice 1: `precommit`
- [x] [chk-tool-precommit] (ac-1) `src/core/tools/precommit.ts`: bước dấu xung đột merge, secret (bảng mẫu là dữ liệu; đọc `scripts/scan-secrets.mjs` và `key_scan.py` thô rồi viết lại, không dùng `typescript`), nguồn lockfile (logic từ `scripts/scan-lockfile.mjs`, trả kết quả có cấu trúc thay vì throw), nhận danh sách đường dẫn qua `safe-path`. Test trước: `test/unit/core/tools/precommit.test.ts` (giá trị secret không xuất hiện trong kết quả, file nhị phân bỏ qua, mã thoát).

### Slice 2: `guard`
- [x] [chk-tool-guard] (ac-2) `src/core/tools/guard.ts` và `src/core/tools/guard-rules.ts` (dữ liệu: tên, mẫu, loại shell hoặc sql, lý do): rule cho xóa đệ quy gốc hoặc home, `git push --force`, `git reset --hard`, và với `--kind sql` là DROP, TRUNCATE, DELETE hoặc UPDATE không WHERE. Chuẩn hóa dấu nháy, nối lệnh, pipe trước khi so khớp. Test trước: `test/unit/core/tools/guard.test.ts` (allow, deny từng rule, né bằng khoảng trắng hoặc hoa thường, không thực thi gì).

### Slice 3: `env-check`
- [x] [chk-tool-env-check] (ac-3) `src/core/tools/env-check.ts`: phân tích `.env` và `.env.example` (chú thích, dấu nháy, `export`), báo thiếu, thừa, rỗng; không bao giờ in giá trị. Test trước: `test/unit/core/tools/env-check.test.ts`.

### Slice 4: `text-check`
- [x] [chk-tool-text-check] (ac-4) `src/core/tools/text-check.ts`: tái dùng `src/core/workflow/text-integrity.ts` (không sao chép logic; nếu cần xuất thêm hàm thì xuất từ module đó), thêm BOM, trộn EOL, ký tự điều khiển, vị trí file:line. Test trước: `test/unit/core/tools/text-check.test.ts` (tiếng Việt đúng không bị báo, mojibake bị báo).

### Slice 5: `redact`
- [x] [chk-tool-redact] (ac-5) `src/core/tools/redact.ts`: tái dùng logic che của `check-log` và `run-check` (xuất hàm dùng chung nếu cần, không nhân đôi), đọc stdin hoặc file, đếm theo loại. Test trước: `test/unit/core/tools/redact.test.ts` (kể cả dòng quá dài và đầu vào độc dưới 2 giây).

### Slice 6: Đồng bộ bề mặt, exercise và cổng toàn bộ
- [x] [chk-tool-gates] (ac-6) Cập nhật `scripts/audit/catalog.mjs`, `README.md`, mẫu hướng dẫn agent, `NOTICE` (nguồn Apache-2.0 và MIT đã dùng); kiểm ngân sách token; bump `X.Y.0-dev.N` một lần bằng `pnpm version:sync`.
- [x] [chk-exercise-tool] (ac-1, ac-2, ac-3, ac-4, ac-5) Thêm nhóm `readonly` vào `scripts/exercise-tool.mjs`: chạy `dist/cli.js tool` thật cho năm tool trên repo mẫu tạm; summary evidence mở đầu bằng `mode: full|partial|code-only`.
- [x] [chk-lint] (ac-6) `pnpm lint` xanh.
- [x] [chk-typecheck] (ac-6) `pnpm typecheck` xanh.
- [x] [check-suite] (ac-1) Toàn bộ test của dự án xanh (`pnpm test`).

## Patterns to Mirror
- Registry và `safe-path` của member 1; `src/core/workflow/text-integrity.ts`; logic che trong `src/core/workflow/check-log.ts` và `run-check.ts`.
- `scripts/scan-secrets.mjs`, `scripts/scan-lockfile.mjs`, `his/tools/dev/his-precommit.sh`: logic nguồn.
- `test/workflow/audit/privacy.test.ts`: cách test để giá trị nhạy cảm không lọt vào kết quả.

## NOT Building
- Tool bật tiến trình hoặc đọc dữ liệu (member 3, 4); `diff-pack`, `doc-drift`, `lint-agent-files`; gắn `guard` vào hook; sửa file.

## Guardrails & Invariants
- Một dòng JSON, lỗi có `hint`; không in giá trị secret ở bất kỳ nhánh nào; không đổi hợp đồng hiện có; golden snapshot không tái sinh để qua test; miễn trừ eslint chỉ co lại.
- Không ghi đè thay đổi chưa commit của phiên khác.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-tool-precommit | `pnpm exec vitest run test/unit/core/tools/precommit.test.ts` | focused |
| ac-2 | chk-tool-guard | `pnpm exec vitest run test/unit/core/tools/guard.test.ts` | focused |
| ac-3 | chk-tool-env-check | `pnpm exec vitest run test/unit/core/tools/env-check.test.ts` | focused |
| ac-4 | chk-tool-text-check | `pnpm exec vitest run test/unit/core/tools/text-check.test.ts` | focused |
| ac-5 | chk-tool-redact | `pnpm exec vitest run test/unit/core/tools/redact.test.ts` | focused |
| ac-6 | chk-tool-gates | `pnpm test:gates` | focused |
| ac-1 ac-2 ac-3 ac-4 ac-5 | chk-exercise-tool | `node scripts/exercise-tool.mjs readonly` | focused |
| ac-6 | chk-lint | `pnpm lint` | full |
| ac-6 | chk-typecheck | `pnpm typecheck` | full |
| ac-1 | check-suite | `pnpm test` | full |
