# Cảnh báo glob không được inputs phủ và trang trong thư mục docs

- **ID:** 20261222-210020-fix-glob-coverage-and-docs-pages
- **Mode:** lite
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 21:00:20 +07:00
- **Updated:** 2026-12-22 21:06:28 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Cảnh báo glob không được inputs phủ và trang trong thư mục docs

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/core/workflow/exercise-advisory.ts` | modified | +1 / -1 |
| `src/core/workflow/untracked-evidence-advisory.ts` | modified | +10 / -5 |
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
| `test/unit/core/workflow/exercise-advisory.test.ts` | modified | +5 / -1 |
| `test/unit/core/workflow/untracked-evidence-advisory.test.ts` | modified | +8 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Lệnh check dùng glob dưới .harnix/ mà inputs không phủ thì được cảnh báo; file giao diện trong docs/ được tính như file giao diện khác, đúng tiêu chí chỉ bỏ file test

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-22 21:03:48 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 21:06:25 +07:00)
- [x] `chk-exercise` (focused): chk-exercise — pass (2026-12-22 21:03:12 +07:00)

## Evidence

- `chk-exercise` — pass (2026-12-22 21:03:12 +07:00): bash -c pnpm run build && node scripts/exercise-advisories.mjs && node scripts/exercise-repo-map-outline.mjs && node scripts/exercise-cli-recovery.mjs — exit 0
- `check-lint` — pass (2026-12-22 21:03:48 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-22 21:06:25 +07:00): pnpm test — exit 0
