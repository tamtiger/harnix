# Plan

## Execution Slices

- [x] [chk-links] Slice 1: RED bằng file Markdown hỏng trong thư mục tạm của test, GREEN bằng cách để `collectMarkdownFiles` trong `test/unit/spec/markdown-links.test.ts` bỏ qua `.harnix/tmp` và `.harnix/cache` (ac-1).
- [x] [chk-flaky] Slice 2: chạy cả suite 3 lần, ghi tên test fail và stderr đầy đủ; ghi danh sách bằng `--add-decision trace-flaky` (ac-2).
- [x] [chk-flaky] Slice 3: sửa nguyên nhân từng test trong danh sách; nếu danh sách có file khác `status-workspace` thì thêm check lặp cho file đó (ac-2).
- [x] [check-lint] Slice 4: lint sạch.
- [x] [check-typecheck] Slice 5: typecheck sạch.
- [x] [check-suite] Slice 6: bump `2.49.0-dev.1` bằng `pnpm version:sync`, rồi cả suite xanh.

## Patterns to Mirror

Cách đặt `{ timeout: ... }` từng test trong `status-workspace.test.ts`.

## NOT Building

Không thêm retry toàn cục, không đổi mã sản phẩm, không xóa file của người dùng.

## Guardrails & Invariants

Số test và assertion không giảm.

## Verification Matrix

| Tiêu chí | Check |
| --- | --- |
| ac-1 | chk-links |
| ac-2 | chk-flaky |
| ac-1, ac-2 | check-lint, check-typecheck, check-suite |
