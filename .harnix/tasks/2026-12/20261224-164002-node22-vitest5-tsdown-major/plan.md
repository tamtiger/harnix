# Kế hoạch

- [x] [chk-gates] Slice 1 (ac-4): đọc tài liệu chuyển đổi vitest 5 (context7); nâng `vitest`, `@vitest/coverage-v8`, sửa `vitest.config.ts`; so coverage trước/sau.
- [x] [chk-pack] Slice 2 (ac-3): thay tsup bằng tsdown (`tsup.config.ts` sang `tsdown.config.ts`, scripts, eslint/prettier globs); so danh sách file trong tarball trước và sau.
- [x] [chk-floor] Slice 3 (ac-2): tải Node 22 thấp nhất vào `.harnix/tmp/node-floor/`, chạy `scripts/smoke-node-floor.mjs`.
- [x] [chk-gates] Slice 4 (ac-1): đổi `engines`, target, tài liệu (README, PRD, IMPLEMENTATION_PLAN, AGENTS.md), test ghim chuỗi `>=18`; `pnpm version:sync 3.0.0`.
- [x] [check-suite] Slice 5: `pnpm release:check` và lint, typecheck.

## Rollback
Revert commit; không có dữ liệu di trú.
