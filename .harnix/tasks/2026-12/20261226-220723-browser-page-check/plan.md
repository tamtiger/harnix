# Implementation Plan: Tool kiểm trang web ở nhiều cỡ màn hình

## Execution Slices

- [x] [chk-page] Slice 1 (ac-1, ac-2, ac-3): RED rồi GREEN: `check` trong `src/tools-scripts/browser.mjs` (tách module riêng nếu file dài thêm nhiều); test bằng Playwright giả như test hiện có, gồm trang lỗi JavaScript, 404, ảnh hỏng, ảnh ẩn, tràn ngang, vùng cuộn có chủ ý
- [x] [chk-page] Slice 2 (ac-4, ac-5, ac-6): RED rồi GREEN: `--viewport`, `--until`, đường dẫn ảnh đi qua `insideCwd`; khai báo cờ và ví dụ trong `src/core/tools/browser.ts`
- [x] [chk-guide] Slice 3 (ac-7): Cập nhật `ui-ux.md`, reference `web`, `references/tools.md`; ghi nguồn demolab trong `docs/HARNESS_RESEARCH.md` và `docs/UPSTREAM_MAPPING.md`
- [x] [chk-exercise] Slice 4 (ac-8): Build rồi chạy thật trên hai trang tạm qua `with-server`
- [x] [check-suite] Slice 5 (ac-1 đến ac-8): README, PRD, CHANGELOG bằng `pnpm version:sync 3.2.0-dev.4`; chạy suite, lint, typecheck

## NOT Building

- Không đo tương phản màu, không so ảnh với bản gốc
- Không cài Playwright; thiếu thì nêu cách cài như hiện nay
- Không thêm quy tắc theo gu thẩm mỹ (màu, số cỡ chữ, kiểu bố cục)

## Guardrails & Invariants

- Phiên bản của member này: 3.2.0-dev.4, chỉ tăng một lần.
- Chỉ mở http và https; không gửi dữ liệu; ảnh chỉ ghi dưới thư mục làm việc.
- Không commit khi chưa được duyệt.

## Verification Matrix

| Criterion | Check ID | Command |
|---|---|---|
| ac-1 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-2 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-3 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-4 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-5 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-6 | chk-page | pnpm exec vitest run test/unit/core/tools |
| ac-7 | chk-guide | pnpm exec vitest run test/workflow |
| ac-8 | chk-exercise | chạy tay, ghi bằng --evidence |
| tất cả | check-suite, chk-lint, chk-types | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` |
