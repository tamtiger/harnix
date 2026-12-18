# Implementation Plan: Tool skill-scan quét skill bên thứ ba

## Execution Slices

### Slice 1: Tool skill-scan
- [x] [chk-skill-scan] (ac-1) Test trước `test/unit/core/tools/skill-scan.test.ts` (dùng `useToolWorkspace`): file sạch cho `ok: true`; file có ký tự zero-width hoặc câu ghi đè chỉ thị cho `ok: false`, exit 1, kèm `file` và `rules` mà không có nội dung; thư mục được duyệt đệ quy; đường dẫn ngoài thư mục làm việc bị từ chối; thiếu `<path...>` báo lỗi dùng. Sau đó viết `src/core/tools/skill-scan.ts` (duyệt `.md`, bỏ symlink, bỏ file trên 256 KiB, tối đa 200 file, `note` nói quét tĩnh chỉ là heuristic) và thêm vào `src/core/tools/registry.ts`.

### Slice 2: Danh mục, tài liệu, phát hành
- [x] [chk-gates] (ac-2) `scripts/audit/catalog.mjs` thêm `skill-scan` (catalog-drift test), README.md và docs/HARNIX_PRD.md nêu tool, `scripts/exercise-tool.mjs` thêm một dòng exercise nếu mẫu hiện có, `pnpm version:sync 2.47.0-dev.2 --summary <text> --kind added`, CHANGELOG.

## Patterns to Mirror
- `src/core/tools/text-check.ts` (đọc nhiều file dưới thư mục làm việc, trả `findings`) và `src/core/doctor/skill-content-finding.ts` (giới hạn duyệt thư mục).

## NOT Building
- Không rule mới, không quét `.harnix/spec` (đã có `doctor`), không tải về, không sửa file.

## Guardrails & Invariants
- Tương thích ngược 100%; `doctor` giữ nguyên hành vi.
- Không sao chép logic duyệt thư mục nếu có thể xuất helper dùng chung mà không phá kiến trúc; nếu xuất thì giữ test kiến trúc xanh.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-skill-scan | `pnpm exec vitest run test/unit/core/tools/skill-scan.test.ts` | focused |
| ac-1, ac-2 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2 | check-suite | `pnpm run test` | full |
