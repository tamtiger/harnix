# PRD: Nhóm tool chạy tiến trình

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Member 3/4 của Epic `20261211-224936-harnix-tool-suite`; phụ thuộc member 1 (`tool-process.ts`, bộ chạy script) và nên chạy sau member 2 (dùng `redact` cho log). Hợp đồng chung ở `spec.md`; lý do chọn tool ở `research.md`. Năm tool này bật tiến trình con trong ranh giới đã nới có hạn chế: `run-summary`, `with-server`, `port-who` (builtin) và `browser`, `e2e-all` (script `.mjs` từ `retails/tools`).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**: năm tool trên; chuyển `browser.mjs` và `e2e-all.mjs` từ `retails/tools` vào `src/tools-scripts/` sau khi đọc file thô và bỏ phần gắn cứng (`../lib/`, `../tracer/`, đường dẫn, tên miền của dự án gốc); test; tài liệu từng tool; bump `X.Y.0-dev.N`.
- **Out-of-Scope (Non-Goals)**: lệnh `run` của `browser` (chạy script tùy ý trong trang, quyết định d1); tự cài playwright; `logcenter`, `investigate`, `sources`, `endpoint-map` và các tool gắn với dự án gốc; kết thúc tiến trình trong `port-who`; tool dữ liệu (member 4).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1** `run-summary`: chạy không shell, JSON mã thoát, thời gian, dòng lỗi, đuôi output; log đã che trong `.harnix/tmp/tool-logs` chỉ khi dự án đã init. Check: `chk-tool-run-summary`.
- **ac-2** `with-server`: khởi động server, chờ cổng, chạy lệnh, luôn dọn server, mã thoát là của lệnh, hết hạn chờ có lỗi rõ. Check: `chk-tool-with-server`.
- **ac-3** `port-who`: tiến trình giữ cổng trên Windows và Linux, chỉ đọc. Check: `chk-tool-port-who`.
- **ac-4** `browser` (login, text, shot, eval): chỉ http(s), che dữ liệu nhạy cảm, thiếu playwright thì lỗi kèm hint, profile trong thư mục làm việc. Check: `chk-tool-browser`.
- **ac-5** `e2e-all`: chạy các script e2e trong thư mục tham số qua `browser`, tóm tắt pass/fail. Check: `chk-tool-e2e-all`.
- **ac-6** Bề mặt đồng bộ cho năm tool; `pnpm test:gates` xanh. Check: `chk-tool-gates`, `chk-lint`, `chk-typecheck`; exercise: `chk-exercise-tool` (ac-1 đến ac-5).

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Mọi tiến trình con đi qua `src/utils/tool-process.ts`; `src/core/tools` không import `node:child_process`, `node:net`, `fetch`; script chỉ chạy bằng `process.execPath`.
- Thăm dò cổng của `with-server` dùng bộ kiểm tra có inject (hàm kết nối do `commands` cung cấp), không import `node:net` trong `core`; test dùng server giả cục bộ và không phụ thuộc cổng cố định.
- `with-server` luôn dọn tiến trình server ở mọi nhánh (thành công, lệnh lỗi, hết hạn chờ, tín hiệu ngắt); cây tiến trình Windows cần kết thúc cả con cháu: kiểm chứng bằng test và exercise.
- `run-summary` che secret bằng logic dùng chung của `redact` trước khi ghi log; không ghi nội dung chưa che.
- `browser` che dữ liệu nhạy cảm bằng bảng luật đóng gói (từ `retails/lib/mask.mjs` sau khi đọc thô), không in cookie hay token.
- Giấy phép: `with_server.py` (Apache-2.0) và mã của người dùng; thông báo vào `NOTICE`.
- Rủi ro r1: lệnh tùy ý do người dùng hoặc agent truyền; khuyến nghị dùng `guard` trước, ghi rõ trong tài liệu từng tool.
- Cây làm việc dùng chung với phiên khác: kiểm tra `git status` trước khi sửa.

## 5. Giả định (Assumptions)
- **assumed**: `port-who` đọc được `netstat -ano` (Windows) và `lsof` hoặc `ss` (Linux) qua `tool-process.ts`; thiếu công cụ thì trả `supported:false` kèm lý do, không đoán. Chưa kiểm trên Linux phiên này.
- **assumed**: script `browser` và `e2e-all` của người dùng chuyển được sang `.mjs` đóng gói sau khi bỏ phần gắn cứng dự án (tác động: ac-4, ac-5 phải co phạm vi). Slice đầu đọc lại nguồn thô để xác nhận.
- **assumed**: playwright là phụ thuộc người dùng tự cài; không cài giúp (đã chốt ở member 1).
- **unknown**: hành vi dừng cây tiến trình server trên Windows (`with-server`); test fixture bắt buộc trước khi viết xong.
