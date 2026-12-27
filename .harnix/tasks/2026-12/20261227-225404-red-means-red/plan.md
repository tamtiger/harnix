# Implementation Plan: Lệnh kiểm tra không báo ổn khi có lỗi hoặc chưa kiểm hết

## Execution Slices

- [x] [chk-exit] Slice 1 (ac-1): test đỏ trong `workflow-batch.test.ts` và `cli-real-process.test.ts`: check đỏ thì exit 1 và JSON không đổi, cho `--run-check`, `--run-checks`, batch; check đỏ có baseline của người dùng thì exit 0. Sửa `src/commands/workflow-command.ts` và `src/commands/workflow-batch.ts`.
- [x] [chk-exit] Slice 2 (ac-5, ac-6): test đỏ cho checklist trống khi vào `verifying` và khi `--finish`; dùng lại `planHasChecklistItem`. Áp phần `status.ts` của bản vá có sẵn.
- [x] [chk-tools] Slice 3 (ac-4): áp phần còn lại của `.harnix/tmp/review/20261227/f1-output-changes.patch` (đã có test từng xanh).
- [x] [chk-tools] Slice 4 (ac-2): thêm luật `unquoted-credential` vào `src/core/tools/precommit-rules.ts`. Test: ba dạng lọt ở trên, có `export`, có ghi chú cuối dòng; và các dòng không được báo: biến môi trường tham chiếu, giá trị mẫu, `password: string`, lời gọi hàm, dòng có chú thích miễn trừ. Chạy lại phép đo báo nhầm trên cả repo.
- [x] [chk-tools] Slice 5 (ac-3): `src/core/tools/lockfile-sources.ts` đọc `resolved` của `package-lock.json` và `yarn.lock`: báo git, http, tarball ngoài `registry.npmjs.org` và `registry.yarnpkg.com`; bỏ qua gói `link` và `file:` nội bộ của workspace.
- [x] [chk-gates] Slice 6: PRD, WORKFLOW, MAINTAINER_REFERENCE, cookbook và skill nêu exit 1; golden chỉ đổi khi có lý do; bump phiên bản, build, `selfhost:sync`.
- [x] [check-lint] [check-suite] Slice 7: lint, suite, `pack:check`, `smoke:tarball`, `scan:release`, rồi `harnix-review` trước khi finish.

## Patterns to Mirror

- `src/core/tools/precommit.ts`: file không đọc được thì không bao giờ "sạch".
- `run-summary` dùng `exitFromOutput`: exit code đi theo kết quả, JSON vẫn in đủ.

## NOT Building

- Cờ tắt hành vi exit 1.
- Soi lockfile của hệ khác (NuGet, pip, Composer).

## Đường lùi

Một commit; revert là trở lại như cũ, không có dữ liệu nào phải chuyển đổi.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-lint | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-suite | `pnpm run test` | full |
| ac-1, ac-5, ac-6 | chk-exit | `pnpm exec vitest run test/integration/commands/workflow-batch.test.ts test/integration/scenarios/cli-real-process.test.ts test/unit/core/workflow test/unit/core/status.test.ts` | focused |
| ac-2, ac-3, ac-4 | chk-tools | `pnpm exec vitest run test/unit/core/tools test/unit/utils` | focused |
| ac-1, ac-4 | chk-gates | `pnpm run test:gates` | focused |
