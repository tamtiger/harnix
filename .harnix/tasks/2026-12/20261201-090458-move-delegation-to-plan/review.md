# Chuyển reference delegation sang harnix-plan

- **ID:** 20261201-090458-move-delegation-to-plan
- **Mode:** lite
- **Follow-up of:** 20261201-085034-subagent-delegation-reference
- **Status:** completed/finishing
- **Created:** 2026-12-01 09:04:58 +07:00
- **Updated:** 2026-12-01 09:10:08 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Chuyển reference delegation từ harnix-implement sang harnix-plan (nơi đọc code nhiều nhất) và thêm dòng trỏ ở implement và verify, không nâng trần token

## Relevant paths

- `README.md`
- `scripts/audit/catalog.mjs`
- `src/skills`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +2 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `src/skills/catalog.ts` | modified | +2 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-plan/references/delegation.md` | added | - |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +2 / -1 |
| `test/integration/commands/skills.test.ts` | modified | +1 / -0 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/skills/catalog.test.ts` | modified | +1 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Reference delegation nằm ở harnix-plan, được trỏ từ mục Explore before asking của plan, và từ harnix-implement và harnix-verify bằng một dòng; harnix-implement không còn reference delegation; catalog, test danh mục, audit catalog và README khớp; trần token không đổi

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-01 09:10:03 +07:00)
- [x] `chk-gates` (focused): Test gates hợp đồng — pass (2026-12-01 09:07:55 +07:00)

## Evidence

- `chk-gates` — pass (2026-12-01 09:07:55 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-01 09:10:03 +07:00): pnpm test — exit 0
