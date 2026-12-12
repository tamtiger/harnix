# PRD: Nhóm tool phân tích chỉ đọc

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Member 2/4 của Epic `20261211-224936-harnix-tool-suite`; phụ thuộc member 1 (registry, `safe-path`). Hợp đồng chung và danh mục nằm ở `spec.md` của Epic; lý do chọn tool nằm ở `research.md`. Năm tool này là phân tích chỉ đọc, thuần TypeScript, không bật tiến trình con: `precommit`, `guard`, `env-check`, `text-check`, `redact`. Ba trong số đó là lớp mỏng bọc mã Harnix đã có (`text-integrity.ts`, logic che output của `check-log` và `run-check`).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**: năm tool trên, mỗi tool một module trong `src/core/tools/` kèm một bản ghi registry; test; mục tài liệu cho từng tool (README, catalog audit, mẫu hướng dẫn agent); bump `X.Y.0-dev.N`.
- **Out-of-Scope (Non-Goals)**: tool bật tiến trình (member 3); tool dữ liệu (member 4); gắn `guard` vào hook nền tảng; sửa file (mọi tool chỉ đọc, `redact` chỉ in ra stdout); mẫu secret dựa trên `typescript` AST.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1** `precommit`: bước dấu xung đột merge, secret, nguồn lockfile; JSON từng bước kèm file:line; không in giá trị secret; mã khác 0 khi fail. Check: `chk-tool-precommit`.
- **ac-2** `guard`: allow/deny kèm tên rule cho shell và `--kind sql`; không thực thi lệnh. Check: `chk-tool-guard`.
- **ac-3** `env-check`: khóa thiếu, thừa, rỗng; không in giá trị. Check: `chk-tool-env-check`.
- **ac-4** `text-check`: mojibake, U+FFFD, BOM, trộn CRLF/LF, ký tự điều khiển, kèm file:line; tái dùng `text-integrity.ts`. Check: `chk-tool-text-check`.
- **ac-5** `redact`: che secret, đường dẫn máy, token từ stdin hoặc file; đếm theo loại; không ghi file. Check: `chk-tool-redact`.
- **ac-6** Bề mặt đồng bộ cho năm tool; `pnpm test:gates` xanh. Check: `chk-tool-gates`, `chk-lint`, `chk-typecheck`; exercise: `chk-exercise-tool` (ac-1 đến ac-5).

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- `src/core/tools` không import `node:child_process`, `node:net`, `fetch`; mỗi file tối đa 300 dòng code; filesystem inject để test tất định.
- Không bao giờ in giá trị secret (d1); không import `typescript` (d2); bảng mẫu secret là dữ liệu (tên rule, mẫu, độ tin cậy), nguồn tham khảo `key_scan.py` (Apache-2.0) chỉ chép sau khi đọc file thô và đối chiếu LICENSE, thông báo vào `NOTICE`.
- `guard` chỉ phân loại chuỗi; bảng rule là dữ liệu; mọi quyết định `deny` có tên rule và lý do ngắn; không có đường nào thực thi lệnh. Nguồn tham khảo: `hookify/rule_engine.py` (Apache-2.0), ag-kit (MIT).
- `redact` dùng thuật toán tuyến tính của logic che hiện có, không regex bậc hai (test hiệu năng dưới 2 giây trên đầu vào độc).
- Cây làm việc dùng chung với phiên khác: kiểm tra `git status` trước khi sửa `README.md` và mẫu hướng dẫn agent.

## 5. Giả định (Assumptions)
- **validated**: `scripts/scan-secrets.mjs` import `typescript` (devDependency) nên không dùng lại trực tiếp được; `text-integrity.ts` và logic che trong `check-log`/`run-check` có sẵn trong `src`.
- **assumed**: mẫu secret theo tiền tố nhà cung cấp cộng chuỗi nháy chung đủ cho `precommit`, yếu hơn script gốc (tác động: bỏ sót secret; ghi trong tài liệu).
- **assumed**: danh sách rule của `guard` là bộ lọc gợi ý, không phải rào chắn bảo mật (tác động: tin nhầm là an toàn; tài liệu nói rõ).
- **unknown**: tỉ lệ dương tính giả của `text-check` trên repo thật; đo ở slice đầu.
