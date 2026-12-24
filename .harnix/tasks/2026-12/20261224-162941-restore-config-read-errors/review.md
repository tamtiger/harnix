# Khôi phục hai điều kiện bị mất ở đợt sửa cuối

- **ID:** 20261224-162941-restore-config-read-errors
- **Mode:** lite
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Follow-up of:** 20261224-132224-single-source-docs-task-grouping
- **Status:** completed/finishing
- **Created:** 2026-12-24 16:29:41 +07:00
- **Updated:** 2026-12-24 16:35:47 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Lỗi đọc config luôn là lỗi có kiểm soát, và script kiểm Antigravity không báo đạt khi phiên thứ hai hỏng hoặc còn sót thư mục tạm

## Relevant paths

- `CHANGELOG.md`
- `README.md`
- `package.json`
- `scripts/exercise-antigravity-hook.mjs`
- `src/core/config`
- `test/unit/core/config`
- `test/workflow/field-exercise-scripts.test.ts`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-antigravity-hook.mjs` | modified | +11 / -4 |
| `src/core/config/config.ts` | modified | +5 / -4 |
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
| `test/unit/core/config/config.test.ts` | modified | +10 / -1 |
| `test/workflow/field-exercise-scripts.test.ts` | modified | +15 / -2 |

## Acceptance criteria

- [x] `ac-1` (met): Config không đọc được (khác thiếu file) báo ConfigValidationError, không lộ lỗi hệ thống có đường dẫn tuyệt đối
- [x] `ac-2` (met): failedConditions nêu phiên agy thứ hai không kết thúc và thư mục tạm còn sót

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-24 16:30:59 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-24 16:34:05 +07:00)
- [x] `chk-focus` (focused): chk-focus — pass (2026-12-24 16:30:13 +07:00)

## Evidence

- `chk-focus` — pass (2026-12-24 16:30:13 +07:00): pnpm exec vitest run test/unit/core/config test/workflow/field-exercise-scripts.test.ts — exit 0
- `check-lint` — pass (2026-12-24 16:30:59 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-24 16:34:05 +07:00): pnpm test — exit 0
