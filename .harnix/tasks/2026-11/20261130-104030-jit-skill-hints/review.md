# Gợi ý skill đúng lúc trong output CLI

- **ID:** 20261130-104030-jit-skill-hints
- **Mode:** lite
- **Epic:** 20261130-104028-skill-loading-optimization
- **Status:** completed/finishing
- **Created:** 2026-11-30 10:40:30 +07:00
- **Updated:** 2026-11-30 11:02:14 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Gợi ý skill đúng lúc trong output CLI

## Relevant paths

- `src/core/workflow/run-check.ts`
- `src/core/workflow/skill-hints.ts`
- `src/core/workflow/transition-advisories.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +3 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +8 / -2 |
| `src/commands/skills.ts` | modified | +8 / -0 |
| `src/core/workflow/exercise-advisory.ts` | modified | +11 / -1 |
| `src/core/workflow/run-check.ts` | modified | +2 / -0 |
| `src/core/workflow/skill-hints.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +10 / -3 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +8 / -8 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +9 / -9 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +10 / -2 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +9 / -9 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +11 / -10 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `test/integration/commands/skills.test.ts` | modified | +29 / -3 |
| `test/unit/core/workflow/run-check.test.ts` | modified | +17 / -0 |
| `test/unit/core/workflow/skill-hints.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +23 / -2 |

## Acceptance criteria

- [x] `ac-1` (met): Chuyển sang ready/ready cho task Full, in_progress/implementing khi relevantPaths chạm bề mặt CLI hoặc skill mà không có check exercise, và verifying/finishing cho task không thuộc epic, mỗi nơi có thêm một advisory một dòng nêu lệnh nạp skill (ready-review, harnix-exercise, harnix-review); advisory không đổi valid, exit code hay TaskRecord
- [x] `ac-2` (met): Một lần chạy --run-check thất bại in một notice một dòng gợi ý harnix skill harnix-debug --raw trên stderr, không thêm trường vào kết quả JSON; lần pass không in gì

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 11:02:10 +07:00)
- [x] `chk-hints` (focused): Test đơn vị skill-hints, transition-advisories, run-check — pass (2026-11-30 10:59:05 +07:00)

## Evidence

- `chk-hints` — pass (2026-11-30 10:59:05 +07:00): pnpm vitest run test/unit/core/workflow/skill-hints.test.ts test/unit/core/workflow/transition-advisories.test.ts test/unit/core/workflow/run-check.test.ts — exit 0
- `check-suite` — pass (2026-11-30 11:02:10 +07:00): pnpm test — exit 0
