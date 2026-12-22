# Gỡ câu lặp giữa workflow.md và các skill để lấy lại chỗ dưới trần token

- **ID:** 20261222-193010-instruction-dedup-headroom
- **Mode:** full
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 19:30:10 +07:00
- **Updated:** 2026-12-22 20:39:20 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Gỡ câu lặp giữa workflow.md và các skill để lấy lại chỗ dưới trần token

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +5 / -9 |
| `README.md` | modified | +1 / -1 |
| `docs/RULE_OWNERSHIP.md` | modified | +2 / -0 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +3 / -3 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -4 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +2 / -2 |
| `src/templates/harnix/workflow.md` | modified | +5 / -5 |

## Acceptance criteria

- [x] `ac-1` (met): Các câu lặp đã nêu trong prd.md (Lite/Full giữa workflow.md và harnix-plan; task blocked giữa plan, implement, verify; ủy thác giữa plan và implement) chỉ còn ở một nơi canonical theo docs/RULE_OWNERSHIP.md, nơi khác trỏ tới; harnix-plan và workflow.md mỗi file còn ít nhất 40 token dưới trần, không nâng trần

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 20:39:18 +07:00)
- [x] `chk-gates` (focused): rule-ownership, instruction-budget và contract test nhanh — pass (2026-12-22 20:36:54 +07:00)

## Evidence

- `chk-gates` — pass (2026-12-22 20:36:54 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-22 20:39:18 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
