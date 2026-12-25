# Implementation Plan: Precommit, check và tool không báo xanh giả, không treo

## Execution Slices

- [ ] [chk-precommit] Slice 1: RED rồi GREEN: `src/core/tools/precommit.ts` `targets()` dùng `git diff --cached -z`, đổi đường dẫn từ gốc repo và đọc file ở gốc đó
- [ ] [chk-precommit] Slice 2: RED rồi GREEN: `src/core/tools/text-files.ts` trả lý do không đọc được; `scan()` gom vào `skipped` và quyết định `ok`
- [ ] [chk-precommit] Slice 3: RED rồi GREEN: bộ đọc đối số trong `src/core/tools` từ chối đối số không được khai báo
- [ ] [chk-stdin] Slice 4: RED rồi GREEN: `src/utils/check-runner.ts` và `src/utils/tool-process.ts` đặt `stdio` là `ignore`, `pipe`, `pipe`
- [ ] [chk-gates] Slice 5: Cập nhật mô tả tool trong `docs/MAINTAINER_REFERENCE.md`, CHANGELOG và `pnpm version:sync 3.1.0-dev.2`
- [ ] [check-suite] Slice 6: Chạy toàn bộ suite

## Patterns to Mirror
- `src/core/tools/text-check.ts` (đếm `skipped`) và `src/core/tools/skill-scan.ts` (đường dẫn không tồn tại thì thoát 2)

## NOT Building
- Không thêm rule secret mới
- Không giải mã UTF-16: chỉ báo là chưa đọc
- Không đổi trần thời gian

## Guardrails & Invariants
- Test tái hiện phải đỏ trên 3.0.0 trước khi sửa.
- Không regenerate golden để làm test xanh, trừ chuỗi thông báo mới có chủ đích.
- Quyết định: File quá lớn hoặc vượt trần làm precommit không đạt; file nhị phân chỉ được liệt kê. Ảnh và font được stage thường xuyên nên chặn sẽ gây nhiễu, còn một file văn bản lớn chưa đọc thì chưa thể gọi là sạch.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-precommit | `pnpm exec vitest run test/unit/core/tools` | focused |
| ac-2 | chk-precommit | `pnpm exec vitest run test/unit/core/tools` | focused |
| ac-3 | chk-precommit | `pnpm exec vitest run test/unit/core/tools` | focused |
| ac-4 | chk-stdin | `pnpm exec vitest run test/unit/utils/check-runner.test.ts test/unit/utils/tool-process.test.ts` | focused |
| ac-5 | chk-precommit | `pnpm exec vitest run test/unit/core/tools` | focused |
| ac-6 | chk-gates | `pnpm test:gates` | focused |
| tất cả | check-suite | `pnpm run test` | full |
| tất cả | chk-types | `pnpm run typecheck` | full |
| tất cả | chk-lint | `pnpm run lint` | full |
