# PRD: Nhóm tool đọc dữ liệu và báo cáo

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Member 4/4 của Epic `20261211-224936-harnix-tool-suite`; phụ thuộc member 1. Hợp đồng chung ở `spec.md`; lý do chọn tool ở `research.md`. Ba tool đọc dữ liệu: `peek` (cấu trúc và mẫu của file dữ liệu lớn), `office-text` (docx, xlsx ra Markdown, thay cho phần dễ nhất của `docmd` mà không cần Python) và `session-report` (báo cáo dùng agent theo nền tảng Harnix hỗ trợ).

Điểm rủi ro cao nhất của Epic nằm ở đây: các adapter của `scripts/audit` hiện chỉ đếm sự kiện và số ký tự kết quả, không đọc token, và Cursor chưa có adapter. Vì vậy `session-report` bắt đầu bằng một slice khảo sát định dạng transcript từng nền tảng và chỉ hứa những gì khảo sát xác nhận (quyết định d1).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**: ba tool trên; `src/core/tools/zip-reader.ts` (đọc zip bằng `node:zlib`, giới hạn giải nén); đọc transcript qua adapter có thể dùng lại từ `scripts/audit/adapters/` (chuyển phần dùng chung vào `src/core/tools/session/`, không import từ `scripts/` vào `src`); tài liệu nêu rõ phạm vi hỗ trợ của `session-report`; test; bump `X.Y.0-dev.N`.
- **Out-of-Scope (Non-Goals)**: PDF, OCR, xlsx recalc; ghi file; gửi dữ liệu ra ngoài; chi phí quy đổi tiền khi nền tảng không ghi token; sửa hay thay `scripts/audit-agent-usage.mjs` (vẫn là script chạy tay không phát hành); đoán số liệu cho nền tảng chưa đọc được.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1** `peek`: cấu trúc, đếm, khóa hoặc cột phổ biến kèm kiểu, mẫu đã cắt gọn cho JSON, NDJSON, CSV, log; không đọc cả file lớn vào bộ nhớ. Check: `chk-tool-peek`.
- **ac-2** `office-text`: `.docx` và `.xlsx` ra Markdown bằng `node:zlib`; giới hạn giải nén; bỏ macro và liên kết ngoài; `.pdf` báo chưa hỗ trợ. Check: `chk-tool-office-text`.
- **ac-3** `session-report`: số đếm theo từng nền tảng (`claude`, `codex`, `kiro`, `antigravity`, `opencode`, `cursor`); token chỉ ở nền tảng có ghi; `supported:false` kèm lý do khi không đọc được; không in prompt, nội dung tin nhắn hay đường dẫn máy. Check: `chk-tool-session-report`.
- **ac-4** Bề mặt đồng bộ cho ba tool, nêu rõ phạm vi hỗ trợ của `session-report`; `pnpm test:gates` xanh. Check: `chk-tool-gates`, `chk-lint`, `chk-typecheck`; exercise: `chk-exercise-tool` (ac-1 đến ac-3).

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- `src/core/tools` không bật tiến trình, không mạng; đọc transcript qua filesystem inject; mỗi file tối đa 300 dòng code.
- Quyền riêng tư (r2): kết quả chỉ chứa số đếm và tên trong danh mục đóng; test quyền riêng tư theo mẫu `test/workflow/audit/privacy.test.ts` chặn prompt, đường dẫn máy và nội dung tin nhắn xuất hiện trong đầu ra.
- Trôi định dạng transcript (r1): đọc phòng thủ, bỏ qua dòng lạ, fixture trong test, ghi phiên bản nền tảng đã khảo sát vào tài liệu; không bao giờ đoán.
- `office-text` giới hạn tổng kích thước giải nén và số mục zip, từ chối đường dẫn mục có `..`, và không đọc macro hay liên kết ngoài; không thêm runtime dependency (d2).
- Tham khảo `analyze-sessions.mjs` (Apache-2.0) và `docmd` chỉ sau khi đọc file thô; thông báo giấy phép vào `NOTICE`.
- Cây làm việc dùng chung với phiên khác: kiểm tra `git status` trước khi sửa.

## 5. Giả định (Assumptions)
- **validated**: adapter `scripts/audit/adapters` chỉ đếm sự kiện và ký tự kết quả, không đọc token; Cursor chưa có adapter.
- **assumed**: transcript Codex, Kiro, Antigravity, OpenCode đọc được ổn định bằng cách chuyển logic adapter sang TypeScript; slice 3 khảo sát để xác nhận, nền tảng không xác nhận được thì `supported:false`.
- **assumed**: docx và xlsx cỡ thường đọc được chỉ bằng `node:zlib` và phân tích XML đơn giản (tác động: ac-2 hẹp lại; PDF đã loại khỏi phạm vi).
- **unknown** (tác động cao): có nền tảng nào ghi token trong transcript hay không; kết quả khảo sát quyết định ma trận cuối, không hứa trước.
