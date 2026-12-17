# Implementation Plan: AGENTS.md cập nhật theo khối Harnix, giữ phần riêng của repo

## Execution Slices

### Slice 1: Module khối AGENTS.md (RED rồi GREEN)
- [x] [check-agents-block] Test đơn vị `test/unit/core/managed/agents-block.test.ts` (RED trước): phân loại `missing | legacy-pristine | legacy-edited | block-clean | block-edited | malformed`; thay khối giữ byte ngoài khối; CRLF; hai heading legacy; xóa dòng `Harnix version` cũ, không nhân đôi H1; bản sao lưu `.harnix/tmp/backups` trước khi ghi; fixture mô phỏng file repo `his` (H1, version cũ, năm mục riêng, hai mục sinh ra ở cuối); thêm cuối file. Sau đó `src/core/managed/agents-block.ts` (ac-1, ac-2, ac-3)

### Slice 2: Nối vào update và manifest
- [x] [check-agents-block] `desiredFiles` thôi quản lý AGENTS.md nguyên file; `updateProject` gọi module khối, ghi manifest entry `agents-bootstrap` với hash của khối; kết quả vào `created/updated/preserved` và `notice`; test tích hợp `test/integration/commands/update.test.ts` (tạo mới, cập nhật chỉ khối, legacy đã sửa, khối sửa tay, dry-run, idempotent) (ac-1, ac-2, ac-3)

### Slice 3: Template, tài liệu và bản phát hành
- [x] [check-gates] Template `agents.ts` bọc nội dung sinh trong marker; đồng bộ README, AGENTS.md gốc, PRD, WORKFLOW, IMPLEMENTATION_PLAN; `pnpm selfhost:sync` nếu cần; `pnpm version:sync 2.47.0-dev.1 --summary ... --kind changed` và CHANGELOG (ac-4)

### Slice 4: Verify
- [x] [check-static] Typecheck chỉ-đọc `pnpm run typecheck` xanh (ac-1)
- [x] [check-suite] Toàn bộ test của dự án xanh (`pnpm run test`) (ac-1)

## Patterns to Mirror
- `src/core/global/managed-markers.ts` (`locateManagedBlock`, `renderManagedBlock`, `appendManagedBlock`): khối marker, giữ EOL.
- `src/core/managed/decision.ts` và `test/unit/core/managed/project-files.test.ts`: bảng quyết định sở hữu và cách test.
- `test/integration/commands/update.test.ts`: dựng repo tạm cô lập, không đụng home thật.

## NOT Building
- Không đổi file agent user-global, không thêm lệnh hay cờ công khai, không gộp nội dung trùng ngoài khối, không sửa phần của người dùng.

## Guardrails & Invariants
- Tương thích ngược: manifest cũ và AGENTS.md legacy đọc được; không mất dữ liệu người dùng ở bất kỳ nhánh nào (kể cả khi không nhận ra legacy).
- Kiến trúc: core không import Commander/Inquirer; module ≤ 300 dòng code; `ChangeLog` và golden không regenerate để làm pass.
- Không `harnix update` trên home thật trong test.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3 | check-agents-block | `pnpm vitest run test/unit/core/managed test/unit/commands/update.test.ts test/integration/commands/update.test.ts` | focused |
| ac-1, ac-4 | check-gates | `pnpm test:gates` | focused |
| ac-1 | check-static | `pnpm run typecheck` | full |
| ac-1 | check-suite | `pnpm run test` | full |
