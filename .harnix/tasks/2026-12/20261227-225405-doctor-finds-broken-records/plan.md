# Implementation Plan: doctor thấy hết dữ liệu hỏng và chỉ đúng chỗ sửa

## Execution Slices

- [x] [chk-doctor] Slice 1 (ac-1, ac-2): test đỏ với epic cụt, epic sai schema, epic trong kho và epicId mồ côi; module mới `src/core/doctor/project-epics.ts` cùng test, mã `epic-unreadable` và `task-epic-missing`.
- [x] [chk-doctor] Slice 2 (ac-3): test đỏ với id lệch; `project-tasks.ts` (đang 304 dòng kể cả dòng trống) giữ khóa theo tên thư mục, thêm mã `task-id-mismatch`; `task-preflight.ts` dùng đường dẫn thư mục.
- [x] [chk-doctor] Slice 3 (ac-4): `archived-tasks.ts` trả thêm danh sách không đọc được; mã `archived-task-unreadable`. Test: `doctor` và `leftovers` cùng nêu một danh sách.
- [x] [chk-commands] Slice 4 (ac-5): `config.ts` nêu số dòng từ bộ đọc YAML và gợi ý sửa; `epic` và `leftovers` kiểm config trước khi đọc.
- [x] [chk-commands] Slice 5 (ac-6): `task-resume.ts` tách ba lỗi, mỗi lỗi một gợi ý; test cho từng loại.
- [x] [chk-gates] Slice 6: PRD, MAINTAINER_REFERENCE, skill liên quan; bump phiên bản, build, `selfhost:sync`.
- [x] [check-lint] [check-suite] Slice 7: lint, suite, `pack:check`, `smoke:tarball`, `scan:release`, rồi `harnix-review` trước khi finish.

## Patterns to Mirror

- `src/core/doctor/layout-finding.ts`: một phát hiện, một module, một test.
- `isReadFailure` trong `project-tasks.ts`: phân biệt không đọc được với sai nội dung.

## NOT Building

- Tự sửa record hỏng, hoặc lệnh dọn kho mới.

## Đường lùi

Một commit; revert là trở lại như cũ, vì không ghi dữ liệu nào.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-lint | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4 | chk-doctor | `pnpm exec vitest run test/unit/core/doctor test/integration/commands/doctor.test.ts test/integration/scenarios/doctor-exit.test.ts` | focused |
| ac-5, ac-6 | chk-commands | `pnpm exec vitest run test/unit/core/config test/integration/commands` | focused |
| ac-1, ac-5 | chk-gates | `pnpm run test:gates` | focused |
