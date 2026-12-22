# Chặn đầu vào sai và làm rõ hint của workflow và repo-map

- **ID:** 20261222-132503-harden-workflow-flag-errors
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-22 13:25:03 +07:00
- **Updated:** 2026-12-22 16:15:09 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 4/4 passed |

## Goal

Chặn đường dẫn ghép bằng dấu phẩy và gợi ý khi gọi hai action

## Relevant paths

- `CHANGELOG.md`
- `package.json`
- `src/cli-hints.ts`
- `src/commands/workflow-*.ts`
- `src/core/repo-map/refs.ts`
- `src/core/workflow/**`
- `test/**`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/prompts/agent-usage-audit-and-refactor.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/cli-hints.ts` | modified | +8 / -0 |
| `src/commands/workflow-error-hints.ts` | modified | +11 / -0 |
| `src/commands/workflow-flags.ts` | modified | +2 / -1 |
| `src/core/repo-map/refs.ts` | modified | +11 / -1 |
| `src/core/workflow/batch-apply.ts` | modified | +3 / -0 |
| `src/core/workflow/input-match-advisory.ts` | added | - |
| `src/core/workflow/path-list.ts` | added | - |
| `src/core/workflow/plan-edit.ts` | modified | +3 / -0 |
| `src/core/workflow/transition-advisories.ts` | modified | +2 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/integration/scenarios/workflow-input-hints.test.ts` | added | - |
| `test/support/audit-modules.ts` | modified | +1 / -0 |
| `test/unit/core/workflow/input-match-advisory.test.ts` | added | - |
| `test/unit/core/workflow/path-list.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): `--set-paths` và `--batch` từ chối đường dẫn có dấu phẩy nằm ngoài `{}` với exit 2, task không đổi và hint nêu cách lặp cờ; glob như `src/{a,b}.ts` vẫn được nhận
- [x] `ac-2` (met): Gọi hai action workflow cùng lúc giữ nguyên thông báo lỗi và thêm hint chạy từng action; khi có `--reset-breaker` thì hint nêu cần người dùng cho phép
- [x] `ac-3` (met): `harnix workflow --criterion <id> --waive` (và `--waived`) trả hint chạy được: `--batch --file` với `status: "waived"` và `waiverReason`, không còn gợi ý `--save`
- [x] `ac-4` (met): `repo-map --refs` nhận chuỗi không phải định danh như `a.b.c`, `Name(` hoặc `class Name` thì vẫn exit 2 nhưng hint nêu sẵn lệnh `--refs` với định danh đã tách
- [x] `ac-5` (met): Vào `ready` khi một input của required check không khớp file nào thì có advisory nêu input đó, `valid` và exit code không đổi

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 16:13:51 +07:00)
- [x] `chk-flags` (focused): Test đường dẫn, hint lỗi và advisory input — pass (2026-12-22 16:10:26 +07:00)
- [x] `check-lint` (full): Lint và định dạng — pass (2026-12-22 16:14:21 +07:00)
- [x] `check-typecheck` (full): Kiểm tra kiểu — pass (2026-12-22 16:14:28 +07:00)

## Evidence

- `chk-flags` — pass (2026-12-22 16:10:26 +07:00): pnpm exec vitest run plan-edit batch workflow-error-hints cli-hints refs transition-advisories — exit 0
- `check-suite` — pass (2026-12-22 16:13:51 +07:00): pnpm test — exit 0
- `check-lint` — pass (2026-12-22 16:14:21 +07:00): pnpm lint — exit 0
- `check-typecheck` — pass (2026-12-22 16:14:28 +07:00): pnpm typecheck — exit 0
