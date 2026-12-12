# Implementation Plan: Nhóm tool đọc dữ liệu và báo cáo

## Execution Slices

### Slice 1: `peek`
- [x] [chk-tool-peek] (ac-1) `src/core/tools/peek.ts`: nhận diện JSON, NDJSON, CSV, log theo phần đầu file; đọc theo luồng với giới hạn byte; tổng hợp khóa hoặc cột và kiểu; cắt gọn giá trị dài. Test trước: `test/unit/core/tools/peek.test.ts` (file nhỏ, file vượt giới hạn, CSV có dấu nháy và xuống dòng, JSON hỏng).

### Slice 2: `office-text`
- [x] [chk-tool-office-text] (ac-2) `src/core/tools/zip-reader.ts` (đọc danh mục trung tâm, giải nén bằng `node:zlib`, giới hạn kích thước và số mục, từ chối đường dẫn `..`) và `src/core/tools/office-text.ts` (docx: đoạn, tiêu đề, bảng; xlsx: sheet, ô theo bảng, giới hạn hàng; bỏ macro và liên kết ngoài; pdf báo chưa hỗ trợ). Test trước: `test/unit/core/tools/zip-reader.test.ts` (zip bomb, đường dẫn độc) và `test/unit/core/tools/office-text.test.ts` (fixture docx và xlsx nhỏ sinh bằng mã trong test).

### Slice 3: Khảo sát transcript từng nền tảng
- [x] [chk-tool-session-report] (ac-3) Giao cho subagent rẻ nhất khảo sát (chỉ đọc): vị trí và định dạng transcript của Claude, Codex, Kiro, Antigravity, OpenCode và Cursor trên máy này, trường nào ghi token, và phiên bản nền tảng; kết quả ghi vào `research/session-formats.md` của task, mỗi nền tảng một dòng supported hoặc không kèm bằng chứng. Mô hình chính xác minh lại bằng cách mở các file nguồn trước khi dùng. Không đoán nền tảng chưa kiểm.

### Slice 4: `session-report`
- [x] [chk-tool-session-report] (ac-3) `src/core/tools/session/` (bộ đọc từng nền tảng: `claude.ts`, `codex.ts`, `kiro.ts`, `antigravity.ts`, `opencode.ts`, `cursor.ts` nếu khảo sát cho phép; còn lại trả `supported:false` kèm lý do) và `src/core/tools/session-report.ts`. Chuyển phần logic dùng chung từ `scripts/audit/adapters/*.mjs` sang TypeScript trong `src`, không import từ `scripts/`. Test trước: `test/unit/core/tools/session-report.test.ts` (fixture từng nền tảng; nền tảng thiếu dữ liệu; test quyền riêng tư theo `test/workflow/audit/privacy.test.ts`).

### Slice 5: Đồng bộ bề mặt, exercise và cổng toàn bộ
- [x] [chk-tool-gates] (ac-4) `scripts/audit/catalog.mjs`, `README.md`, mẫu hướng dẫn agent, `NOTICE`, tài liệu nêu phạm vi hỗ trợ của `session-report`; kiểm ngân sách token; Epic đóng bằng bản phát hành `X.(Y+1).0` với `--fold-dev` (member cuối theo thứ tự).
- [x] [chk-exercise-tool] (ac-1, ac-2, ac-3) Nhóm `data` trong `scripts/exercise-tool.mjs`: chạy `dist/cli.js tool` thật cho ba tool trên dữ liệu mẫu tạm; summary evidence mở đầu bằng `mode: full|partial|code-only`.
- [x] [chk-lint] (ac-4) `pnpm lint` xanh.
- [x] [chk-typecheck] (ac-4) `pnpm typecheck` xanh.
- [x] [check-suite] (ac-1) Toàn bộ test của dự án xanh (`pnpm test`).

## Patterns to Mirror
- `scripts/audit/adapters/*.mjs` và `scripts/audit/common.mjs`: cách đọc transcript và danh mục đóng; `test/workflow/audit/privacy.test.ts`: kiểm quyền riêng tư.
- `analyze-sessions.mjs` (Apache-2.0) cho cách đọc JSONL và loại trùng; `docmd` cho cấu trúc docx và xlsx.
- Registry, `safe-path` và `Verification` của member 1.

## NOT Building
- PDF, OCR, xlsx recalc; ghi file; chi phí quy đổi tiền khi nền tảng không ghi token; thay `scripts/audit-agent-usage.mjs`.

## Guardrails & Invariants
- Một dòng JSON, lỗi có `hint`; không in prompt, nội dung tin nhắn hay đường dẫn máy; không đoán số liệu; giới hạn kích thước ở mọi bộ đọc; golden snapshot không tái sinh để qua test; miễn trừ eslint chỉ co lại.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-tool-peek | `pnpm exec vitest run test/unit/core/tools/peek.test.ts` | focused |
| ac-2 | chk-tool-office-text | `pnpm exec vitest run test/unit/core/tools/office-text.test.ts test/unit/core/tools/zip-reader.test.ts` | focused |
| ac-3 | chk-tool-session-report | `pnpm exec vitest run test/unit/core/tools/session-report.test.ts` | focused |
| ac-4 | chk-tool-gates | `pnpm test:gates` | focused |
| ac-1 ac-2 ac-3 | chk-exercise-tool | `node scripts/exercise-tool.mjs data` | focused |
| ac-4 | chk-lint | `pnpm lint` | full |
| ac-4 | chk-typecheck | `pnpm typecheck` | full |
| ac-1 | check-suite | `pnpm test` | full |
