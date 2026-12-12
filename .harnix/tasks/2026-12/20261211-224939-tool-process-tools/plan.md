# Implementation Plan: Nhóm tool chạy tiến trình

## Execution Slices

### Slice 1: `run-summary`
- [x] [chk-tool-run-summary] (ac-1) `src/core/tools/run-summary.ts`: chạy qua `tool-process`, tách dòng lỗi (mẫu `error`, `fail`, `exception`, mã thoát khác 0), đuôi output, che bằng logic của `redact`, ghi log vào `.harnix/tmp/tool-logs/<id>.log` chỉ khi có `.harnix/config.yaml`. Test trước: `test/unit/core/tools/run-summary.test.ts` (lệnh thành công, lệnh lỗi, output rất dài, secret bị che, chưa init thì không ghi).

### Slice 2: `with-server`
- [x] [chk-tool-with-server] (ac-2) `src/core/tools/with-server.ts`: đọc `with_server.py` thô rồi viết lại; khởi động server, thăm dò cổng qua hàm inject, chạy lệnh, dọn server ở mọi nhánh. Test trước: `test/unit/core/tools/with-server.test.ts` (server giả; lệnh lỗi; hết hạn chờ; ngắt giữa chừng vẫn dọn).

### Slice 3: `port-who`
- [x] [chk-tool-port-who] (ac-3) `src/core/tools/port-who.ts`: Windows dùng `Get-NetTCPConnection` hoặc `netstat -ano`, Linux dùng `ss` hoặc `lsof`, đều qua `tool-process`; chuẩn hóa kết quả. Test trước: `test/unit/core/tools/port-who.test.ts` (bộ chạy giả trả đầu ra mẫu của từng hệ điều hành; cổng trống).

### Slice 4: `browser` và `e2e-all` (script)
- [x] [chk-tool-browser] (ac-4) Đọc `retails/tools/browser.mjs` và `retails/lib` thô; viết `src/tools-scripts/browser.mjs` (login, text, shot, eval), bỏ `run` và mọi phần gắn cứng; bảng che dữ liệu nhạy cảm đóng gói trong script. Test trước: `test/unit/core/tools/browser.test.ts` (đăng ký, thiếu playwright, URL không phải http(s), che dữ liệu bằng hàm thuần).
- [x] [chk-tool-e2e-all] (ac-5) `src/tools-scripts/e2e-all.mjs` từ `retails/tools/e2e-all.mjs`, thư mục và helper là tham số. Test trước: `test/unit/core/tools/e2e-all.test.ts`.

### Slice 5: Đồng bộ bề mặt, exercise và cổng toàn bộ
- [x] [chk-tool-gates] (ac-6) `scripts/audit/catalog.mjs`, `README.md`, mẫu hướng dẫn agent, `NOTICE`; kiểm ngân sách token; bump `X.Y.0-dev.N` một lần.
- [x] [chk-exercise-tool] (ac-1, ac-2, ac-3, ac-4, ac-5) Nhóm `process` trong `scripts/exercise-tool.mjs`: chạy `dist/cli.js tool` thật với server giả, cổng thật, và playwright thiếu; summary evidence mở đầu bằng `mode: full|partial|code-only`.
- [x] [chk-lint] (ac-6) `pnpm lint` xanh.
- [x] [chk-typecheck] (ac-6) `pnpm typecheck` xanh.
- [x] [check-suite] (ac-1) Toàn bộ test của dự án xanh (`pnpm test`).

## Patterns to Mirror
- `src/utils/check-runner.ts` và `tool-process.ts` (member 1); logic che của `redact` (member 2).
- `retails/tools/browser.mjs`, `retails/tools/e2e-all.mjs`, `webapp-testing/scripts/with_server.py`: nguồn logic.
- `test/support/builders.ts` và tiền lệ test dùng thư mục tạm; mỗi file test không quá 400 dòng.

## NOT Building
- `browser run`, tự cài playwright, `logcenter`/`investigate`/`sources`/`endpoint-map`, kết thúc tiến trình, tool dữ liệu.

## Guardrails & Invariants
- Một dòng JSON, lỗi có `hint`; không shell; mọi tiến trình qua `tool-process`; không in secret hay đường dẫn tuyệt đối; golden snapshot không tái sinh để qua test; miễn trừ eslint chỉ co lại.
- Test không dùng cổng cố định và dọn mọi tiến trình con dù test lỗi.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-tool-run-summary | `pnpm exec vitest run test/unit/core/tools/run-summary.test.ts` | focused |
| ac-2 | chk-tool-with-server | `pnpm exec vitest run test/unit/core/tools/with-server.test.ts` | focused |
| ac-3 | chk-tool-port-who | `pnpm exec vitest run test/unit/core/tools/port-who.test.ts` | focused |
| ac-4 | chk-tool-browser | `pnpm exec vitest run test/unit/core/tools/browser.test.ts` | focused |
| ac-5 | chk-tool-e2e-all | `pnpm exec vitest run test/unit/core/tools/e2e-all.test.ts` | focused |
| ac-6 | chk-tool-gates | `pnpm test:gates` | focused |
| ac-1 ac-2 ac-3 ac-4 ac-5 | chk-exercise-tool | `node scripts/exercise-tool.mjs process` | focused |
| ac-6 | chk-lint | `pnpm lint` | full |
| ac-6 | chk-typecheck | `pnpm typecheck` | full |
| ac-1 | check-suite | `pnpm test` | full |
