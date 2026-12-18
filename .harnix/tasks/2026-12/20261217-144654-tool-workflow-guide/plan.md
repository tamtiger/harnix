# Implementation Plan: Guide dùng tool đóng gói theo từng giai đoạn workflow

## Execution Slices

### Slice 1: Reference tools
- [x] [chk-gates] (ac-1) Đọc `src/skills/harnix-verify/SKILL.md`, `src/skills/harnix-implement/SKILL.md` và một reference mẫu (`references/evidence.md`) trước khi viết. Tạo `src/skills/harnix-verify/references/tools.md` (tối đa 1200 token): bảng giai đoạn, tool, lệnh, khi nào chạy, điều phải đọc. Ví dụ: implement chạy `with-server` cho kiểm tra cần server và `port-who` khi cổng bận; verify chạy `precommit`, `text-check` (có ký tự vô hình), `redact` trước khi dán log, `run-summary` để rút gọn test dài hoặc `--repeat` để khẳng định flaky; nhập skill bên ngoài thì chạy `skill-scan`; `peek` và `office-text` để đọc file lớn hoặc docx, xlsx. Thêm đúng một dòng trỏ vào mỗi SKILL.md nêu trên, cập nhật dòng phiên bản.

### Slice 2: Test hợp đồng
- [x] [chk-gates] (ac-2) Test trước trong `test/workflow/` (một file ≤400 dòng, dùng `TOOLS` từ `src/core/tools/registry.ts`): mọi tên tool phải xuất hiện trong `tools.md` hoặc trong danh sách ngoại lệ có lý do (ví dụ `guard`, `knowledge`, `find-polluter` đã có chỗ riêng); thêm tool mới mà không nhắc thì test đỏ. Rồi viết reference để test xanh.

### Slice 3: Tài liệu và phát hành đóng epic
- [x] [chk-gates] (ac-2) `scripts/audit/catalog.mjs` thêm reference mới (catalog-drift), README.md và docs/HARNIX_PRD.md nêu guide, `pnpm version:sync 2.47.0 --fold-dev --kind added`, CHANGELOG gộp các mục `2.47.0-dev.N`, `pnpm measure:tokens` xác nhận còn dưới trần.

## Patterns to Mirror
- `src/skills/harnix-verify/references/evidence.md` (giọng văn, độ dài), `test/workflow/skill-reference-audit.test.ts` (cách test quét skill).

## NOT Building
- Không hook tự chạy tool, không đổi `workflow.md` (hết ngân sách), không tool mới, không đổi hành vi tool nào.

## Guardrails & Invariants
- Tương thích ngược 100%; mọi test hợp đồng hiện có giữ xanh, không nâng trần token.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2 | check-suite | `pnpm run test` | full |
