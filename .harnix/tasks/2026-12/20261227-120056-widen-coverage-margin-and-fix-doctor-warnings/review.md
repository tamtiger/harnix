# Nới biên độ phủ test và sửa cảnh báo doctor sai

- **ID:** 20261227-120056-widen-coverage-margin-and-fix-doctor-warnings
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-27 12:00:56 +07:00
- **Updated:** 2026-12-27 12:36:45 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Lần sửa mã tới không còn đỏ vì độ phủ hàm sát sàn, và doctor chỉ nêu việc có thật, không hứa sửa được điều mà --fix không sửa.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +7 / -0 |
| `README.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/doctor/project.ts` | modified | +7 / -6 |
| `src/core/managed/agents-file.ts` | modified | +12 / -0 |
| `src/core/managed/decision.ts` | modified | +5 / -2 |
| `src/core/managed/project-files.ts` | modified | +1 / -0 |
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
| `test/integration/commands/tool.test.ts` | modified | +11 / -0 |
| `test/unit/commands/repo-map-maintenance.test.ts` | modified | +40 / -1 |
| `test/unit/core/doctor/project.test.ts` | modified | +20 / -1 |
| `test/unit/core/global/managed-json.test.ts` | added | - |
| `test/unit/core/global/manifest.test.ts` | modified | +23 / -0 |
| `test/unit/core/journal/learned-overlap.test.ts` | modified | +9 / -0 |
| `test/unit/core/journal/learning-pending.test.ts` | modified | +15 / -1 |
| `test/unit/core/managed/decision.test.ts` | modified | +6 / -0 |
| `test/unit/core/managed/project-files.test.ts` | modified | +11 / -0 |
| `test/unit/core/stack/python-tests.test.ts` | modified | +4 / -0 |
| `test/unit/core/stack/verify-plan.test.ts` | modified | +8 / -0 |
| `test/unit/core/workflow/plan-remove.test.ts` | modified | +1 / -0 |
| `test/unit/core/workflow/replace-check.test.ts` | modified | +31 / -0 |
| `vitest.config.ts` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): harnix doctor báo AGENTS.md chưa có khối Harnix với fixable false và nêu cách tự thêm khối
- [x] `ac-2` (met): Độ phủ hàm của toàn bộ test đạt ít nhất 98,3% và sàn functions trong vitest.config.ts tăng lên 98.1
- [x] `ac-3` (met): harnix doctor không còn báo managed-modified cho guide typescript.md của repo này

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-27 12:23:24 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 12:36:24 +07:00)
- [x] `check-focus` (focused): check-focus — pass (2026-12-27 12:21:46 +07:00)

## Decisions

- **dec-1** — File đã trùng bản mẫu hiện tại được coi là unchanged dù hash trong manifest lệch
  - _Why:_ Không ghi đè nội dung nào nên không thể mất sửa đổi của người dùng; áp dụng chung cho project và global

## Evidence

- `check-focus` — pass (2026-12-27 12:21:46 +07:00): pnpm exec vitest run test/unit/core/doctor test/unit/commands test/unit/core/global test/unit/core/workflow test/unit/core/stack test/unit/core/journal — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-27 12:23:24 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-27 12:36:24 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
