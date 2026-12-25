# Implementation Plan: Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python

## Execution Slices

- [ ] [chk-init] Slice 1: RED rồi GREEN: `src/core/workflow/init-task.ts` bỏ `base` khi check đã khai báo tương đương, dùng lại `equivalentCommand` và hàm của suite gate
- [ ] [chk-init] Slice 2: RED rồi GREEN: `src/core/workflow/facts-hint.ts` so nội dung `renderProjectFacts` bỏ dòng `git-commit`; đo `--preflight` trước và sau trên repo 5.000 file lúc máy rảnh
- [ ] [chk-cli] Slice 3: RED rồi GREEN: `src/cli-workflow-commands.ts` tìm gốc project cho `epic`; `update` dùng `missingProjectError`; `src/cli.ts` xử lý EPIPE của stdout và stderr
- [ ] [chk-detect] Slice 4: RED rồi GREEN: `detectPythonVerify` đọc có trần tối đa 20 file test; `scopePackages` thêm cảnh báo
- [ ] [chk-gates] Slice 5: RED rồi GREEN: viết lại câu Bypass trong `src/templates/harnix/activation.ts` theo ac-9 và ac-10, không vượt ngân sách token; đồng bộ `AGENTS.md`, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, template `workflow.md` và skill `harnix-plan`; sau đó chạy lại A1, A5 (mong đợi làm trực tiếp, có test) và A2 (mong đợi vẫn có task Full) trên Claude Haiku, Kiro v3, OpenCode và Antigravity
- [ ] [chk-gates] Slice 6: Cập nhật `docs/HARNIX_WORKFLOW.md` (facts, check mặc định), `docs/HARNIX_PRD.md`, `AGENTS.md`, ghi giới hạn hook của Kiro engine v2 vào `src/core/platform/facts.ts` và `docs/MAINTAINER_REFERENCE.md`, CHANGELOG và `pnpm version:sync 3.1.0 --fold-dev`
- [ ] [check-suite] Slice 7: Chạy toàn bộ suite

## Patterns to Mirror
- `src/commands/tasks.ts` (tìm gốc project từ thư mục con) và `src/core/workflow/init-checks-notice.ts` (đã biết hai check trùng lệnh)

## NOT Building
- Không nới suite gate hay ready gate
- Không đổi lệnh `pytest` khi dự án có dấu hiệu dùng pytest
- Không cho `--set-paths` nhận đối số trần

## Guardrails & Invariants
- Test tái hiện phải đỏ trên 3.0.0 trước khi sửa.
- Không regenerate golden để làm test xanh, trừ chuỗi thông báo mới có chủ đích.
- Quyết định: Facts được so theo nội dung dựng lại, không theo commit. Cờ luôn bật thì không còn là tín hiệu; ba agent ghi nhận nó trong lần chạy thật đều bỏ qua.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-init | `pnpm exec vitest run test/unit/core/workflow` | focused |
| ac-2 | chk-init | `pnpm exec vitest run test/unit/core/workflow` | focused |
| ac-3 | chk-cli | `pnpm exec vitest run test/integration/commands/epic.test.ts test/integration/commands/update.test.ts test/unit/utils/project-discovery.test.ts` | focused |
| ac-4 | chk-detect | `pnpm exec vitest run test/unit/core/stack` | focused |
| ac-5 | chk-detect | `pnpm exec vitest run test/unit/core/stack` | focused |
| ac-6 | chk-cli | `pnpm exec vitest run test/integration/commands/epic.test.ts test/integration/commands/update.test.ts test/unit/utils/project-discovery.test.ts` | focused |
| ac-7 | chk-gates | `pnpm test:gates` | focused |
| ac-9 | chk-gates | `pnpm test:gates` | focused |
| ac-10 | chk-gates | `pnpm test:gates` | focused |
| tất cả | check-suite | `pnpm run test` | full |
| tất cả | chk-types | `pnpm run typecheck` | full |
| tất cả | chk-lint | `pnpm run lint` | full |
