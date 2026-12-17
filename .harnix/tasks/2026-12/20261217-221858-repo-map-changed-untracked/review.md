# repo-map --changed: file chưa theo dõi, patch bị cắt, diff quá lớn

- **ID:** 20261217-221858-repo-map-changed-untracked
- **Mode:** lite
- **Epic:** 20261217-210956-agent-currency-repo-map-diff
- **Follow-up of:** 20261217-210958-repo-map-changed-context
- **Status:** completed/finishing
- **Created:** 2026-12-17 22:18:58 +07:00
- **Updated:** 2026-12-17 22:29:42 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Sửa ba finding của review epic: --changed <base> liệt kê cả file chưa được Git theo dõi, note riêng khi patch bị cắt, và thông điệp đúng khi diff vượt bộ đệm git

## Relevant paths

- `src/core/repo-map/changed-parse.ts`
- `src/core/repo-map/changed.ts`
- `test/integration/commands/repo-map-diff.test.ts`
- `test/unit/core/repo-map/changed.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +18 / -0 |
| `README.md` | modified | +31 / -31 |
| `docs/HARNIX_PRD.md` | modified | +3 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +3 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-helpers.ts` | modified | +37 / -10 |
| `src/cli-repo-map-command.ts` | added | - |
| `src/cli-workflow-commands.ts` | modified | +3 / -37 |
| `src/commands/repo-map-diff.ts` | added | - |
| `src/commands/repo-map-internal.ts` | modified | +4 / -3 |
| `src/commands/update.ts` | modified | +69 / -12 |
| `src/core/doctor/project.ts` | modified | +3 / -1 |
| `src/core/managed/agents-block.ts` | added | - |
| `src/core/managed/agents-file.ts` | added | - |
| `src/core/repo-map/changed-parse.ts` | added | - |
| `src/core/repo-map/changed.ts` | added | - |
| `src/core/repo-map/context.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +2 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `src/templates/harnix/agents.ts` | modified | +11 / -6 |
| `test/integration/commands/repo-map-diff.test.ts` | added | - |
| `test/unit/cli-helpers.test.ts` | modified | +2 / -2 |
| `test/unit/cli-repo-map-command.test.ts` | added | - |
| `test/unit/core/managed/agents-block.test.ts` | added | - |
| `test/unit/core/managed/agents-file.test.ts` | added | - |
| `test/unit/core/repo-map/changed-parse.test.ts` | added | - |
| `test/unit/core/repo-map/changed.test.ts` | added | - |
| `test/unit/core/repo-map/context.test.ts` | added | - |
| `test/workflow/cli-contract.test.ts` | modified | +2 / -0 |
| `test/workflow/templates.test.ts` | modified | +8 / -2 |

## Acceptance criteria

- [x] `ac-1` (met): harnix repo-map --changed <base> (không có <head>) liệt kê thêm file chưa được Git theo dõi (status ?) kèm mọi symbol của file; file có hunk nằm sau điểm cắt 1 MiB báo note patch-truncated thay cho unreadable; diff vượt bộ đệm git báo lỗi nêu cách thu hẹp phạm vi thay vì gợi ý kiểm tra ref

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 22:24:37 +07:00)
- [x] `check-changed` (focused): check-changed — pass (2026-12-17 22:21:47 +07:00)

## Decisions

- **trace-exercise-untracked** — mode: full. dist/cli.js repo-map --changed HEAD trên repo này liệt kê file chưa theo dõi với status ? kèm symbol; test thật trên repo git tạm phủ file bị .gitignore bỏ qua và so sánh hai ref không có file ?
  - _Why:_ exercise chạy thật

## Evidence

- `check-changed` — pass (2026-12-17 22:21:47 +07:00): pnpm vitest run test/unit/core/repo-map/changed.test.ts test/integration/commands/repo-map-diff.test.ts — exit 0
- `check-suite` — pass (2026-12-17 22:24:37 +07:00): pnpm test — exit 0
