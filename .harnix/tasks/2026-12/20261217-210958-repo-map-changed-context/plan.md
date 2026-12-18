# Implementation Plan: repo-map --changed và --context, nhắc repo-map khi viết prompt

## Execution Slices

### Slice 1: --context (RED rồi GREEN)
- [x] [check-repomap] Test `test/unit/core/repo-map/context.test.ts` (RED trước): `buildRepoMapContext` gộp `outlineRepoMap`, `impactRepoMap`, `impactRepoMapTests`; trần 10 mục mỗi phần, `--limit`, `--format compact`, path lạ `not-found` kèm suggestions. Sau đó `src/core/repo-map/context.ts`; nối cờ `--context` vào `src/cli-workflow-commands.ts`, `src/cli-helpers.ts` (`RepoMapCliOptions`, `validateRepoMapOptions`: loại trừ với chế độ khác) và `src/commands/repo-map-internal.ts` (ac-1)

### Slice 2: --changed (RED rồi GREEN)
- [x] [check-repomap] Test `test/unit/core/repo-map/changed.test.ts` với git runner giả (RED trước): phân tích `--name-status -z`, `--numstat`, hunk `-U0`; giao hunk với symbol từ `extractFileSymbols`; phân trang 20 và `nextOffset`; file xóa, đổi tên, nhị phân; `headSource`; dependents/tests chỉ khi không có `<head>`. Sau đó `src/core/repo-map/changed.ts` và nối cờ như slice 1 (ac-2)
- [x] [check-repomap] Test lỗi và an toàn: ref bắt đầu `-`, ký tự lạ, không phải repo Git, ref không tồn tại, quá hạn 10 giây, đầu ra bị chặn 1 MiB (`truncated`), `--` trước đường dẫn, `git show` bị chặn 256 KiB; một test tích hợp trong `test/integration/commands/repo-map-internal.test.ts` dùng repo Git tạm thật (ac-3)

### Slice 3: Chỉ dẫn cho agent
- [x] [check-gates] `src/templates/harnix/activation.ts` (Rule 10): thêm "viết prompt, brief hoặc plan cho agent khác thì ghi sẵn lệnh `harnix repo-map` nó chạy đầu tiên; `--changed <base>..<head>` cho so sánh nhánh", rút gọn chữ cũ để không nâng `alwaysLoaded`; `src/skills/harnix-plan/references/delegation.md` và `src/skills/harnix-review/SKILL.md`; chạy `pnpm selfhost:sync` nếu template workflow đổi (ac-4)

### Slice 4: Tài liệu và bản phát hành đóng epic
- [x] [check-gates] README, AGENTS.md gốc, PRD, WORKFLOW, IMPLEMENTATION_PLAN, `scripts/audit/catalog.mjs`, `docs/AGENT_USAGE_AUDIT.md` nếu cần; `pnpm version:sync 2.47.0 --fold-dev` và CHANGELOG (ac-5)

### Slice 5: Verify
- [x] [check-static] Typecheck chỉ-đọc `pnpm run typecheck` xanh (ac-1)
- [x] [check-suite] Toàn bộ test của dự án xanh (`pnpm run test`) (ac-1)

## Patterns to Mirror
- `src/core/repo-map/service.ts` (`outlineRepoMap`, `impactRepoMap`, `impactRepoMapTests`) và `compact.ts`: hình dạng kết quả, `not-found` và `suggestions`.
- `src/core/workflow/secret-scan-changes.ts` (runner git inject được, `gitSkipReason`) và `src/utils/git.ts`: chạy git bằng mảng đối số, timeout.
- `test/unit/core/repo-map/outline.test.ts`, `test/integration/commands/repo-map-internal.test.ts`: dựng repo tạm cô lập.

## NOT Building
- Không lập chỉ mục theo ref, không cache cho ref, không đổi hook, không thêm soft-block, không thêm lệnh public mới, không nâng trần token.

## Guardrails & Invariants
- Tương thích ngược 100%: các cờ cũ và đầu ra cũ của `repo-map` không đổi một byte.
- Kiến trúc: core không import Commander; `src/core/repo-map/changed.ts` không import `node:child_process` (chỉ nhận runner); module ≤ 300 dòng code.
- Hook không chạy repo-map; `harnix-review` và golden không regenerate để qua test.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3 | check-repomap | `pnpm vitest run test/unit/core/repo-map test/integration/commands/repo-map-internal.test.ts test/unit/cli-helpers.test.ts` | focused |
| ac-1, ac-4, ac-5 | check-gates | `pnpm test:gates` | focused |
| ac-1 | check-static | `pnpm run typecheck` | full |
| ac-1 | check-suite | `pnpm run test` | full |
