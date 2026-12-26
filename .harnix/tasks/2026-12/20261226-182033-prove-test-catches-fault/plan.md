# Implementation Plan: Tool chứng minh test bắt được lỗi trên bản sao cô lập

## Execution Slices

- [ ] [chk-prove] Slice 1 (ac-4, ac-5, ac-6, ac-7): RED rồi GREEN: tạo và dọn bản sao (file git theo dõi và file mới không bị bỏ qua), kiểm đường dẫn, `--link`; test so toàn bộ cây trước và sau, kể cả khi quá giờ
- [ ] [chk-prove] Slice 2 (ac-1, ac-2, ac-3): RED rồi GREEN: `--revert`, `--swap`, chạy nền trước khi đổi; tiến trình chỉ qua `src/utils/tool-process.ts`
- [ ] [chk-prove] Slice 3 (ac-1): Đăng ký tool, `--help` có ví dụ, `references/tools.md`, skill `harnix-implement` và `harnix-review` trỏ tới đúng lúc
- [ ] [check-suite] Slice 4 (ac-1 đến ac-7): Cập nhật AGENTS.md, PRD, `docs/MAINTAINER_REFERENCE.md` về ranh giới ghi mới, CHANGELOG bằng `pnpm version:sync 3.2.0-dev.3`; chạy thử trên một repo Node và một repo Rust tạm; chạy suite, lint, typecheck

## NOT Building

- Không sửa file nào của cây làm việc, không dùng `git stash`, `git worktree` hay checkout
- Không tự sinh đột biến: người gọi nêu chỗ đổi
- Không cài phụ thuộc trong bản sao
- Không dùng làm cổng bắt buộc của workflow

## Guardrails & Invariants

- Phiên bản của member này: 3.2.0-dev.3, chỉ tăng một lần.
- Mọi file `src/` tối đa 300 dòng mã; lệnh con chỉ qua `src/utils/tool-process.ts`.
- Không commit khi chưa được duyệt.

## Verification Matrix

| Criterion | Check ID | Command |
|---|---|---|
| ac-1 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-2 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-3 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-4 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-5 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-6 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| ac-7 | chk-prove | pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts |
| tất cả | check-suite, chk-lint, chk-types | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` |
