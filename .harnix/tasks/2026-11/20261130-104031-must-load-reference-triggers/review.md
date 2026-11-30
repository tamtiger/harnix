# Điều kiện MUST cho reference giá trị cao

- **ID:** 20261130-104031-must-load-reference-triggers
- **Mode:** lite
- **Epic:** 20261130-104028-skill-loading-optimization
- **Status:** completed/finishing
- **Created:** 2026-11-30 10:40:31 +07:00
- **Updated:** 2026-11-30 11:08:23 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Điều kiện MUST cho reference giá trị cao

## Relevant paths

- `src/skills/harnix-implement/SKILL.md`
- `src/skills/harnix-plan/SKILL.md`
- `src/skills/harnix-verify/SKILL.md`
- `test/workflow/must-load-triggers.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +18 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +5 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -1 |
| `package.json` | modified | +2 / -2 |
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
| `src/skills/harnix-implement/SKILL.md` | modified | +11 / -11 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +12 / -4 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +9 / -9 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +12 / -11 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `test/integration/commands/skills.test.ts` | modified | +29 / -3 |
| `test/unit/core/workflow/run-check.test.ts` | modified | +17 / -0 |
| `test/unit/core/workflow/skill-hints.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +23 / -2 |
| `test/workflow/must-load-triggers.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Câu trỏ tới ready-review, pre-ready-risk (harnix-plan), discoveries, brownfield, feedback (harnix-implement) và evidence (harnix-verify) đều chứa MUST kèm điều kiện kích hoạt, trong ngân sách token hiện có (không nâng trần), và test must-load-triggers giữ điều đó

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 11:07:57 +07:00)
- [x] `chk-must` (focused): Test must-load-triggers và ngân sách token skill — pass (2026-11-30 11:03:54 +07:00)

## Evidence

- `chk-must` — pass (2026-11-30 11:03:54 +07:00): pnpm vitest run test/workflow/must-load-triggers.test.ts test/workflow/instruction-budget.test.ts test/workflow/skill-reference-audit.test.ts — exit 0
- `check-suite` — pass (2026-11-30 11:07:57 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
