# Sửa lỗi review epic: hint đường dẫn và advisory bằng chứng

- **ID:** 20261222-204155-fix-epic-review-findings
- **Mode:** lite
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 20:41:55 +07:00
- **Updated:** 2026-12-22 20:53:59 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 1/1 passed |

## Goal

Sửa lỗi review epic: hint đường dẫn và advisory bằng chứng

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/commands/workflow-error-hints.ts` | modified | +6 / -2 |
| `src/core/repo-map/outline.ts` | modified | +4 / -2 |
| `src/core/tasks/task-validate-common.ts` | modified | +2 / -2 |
| `src/core/workflow/untracked-evidence-advisory.ts` | modified | +7 / -4 |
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
| `test/unit/commands/workflow-error-hints.test.ts` | modified | +15 / -0 |
| `test/unit/core/repo-map/outline-helpers.test.ts` | modified | +43 / -1 |
| `test/unit/core/repo-map/outline.test.ts` | modified | +0 / -26 |
| `test/unit/core/tasks/task-validate.test.ts` | modified | +20 / -0 |
| `test/unit/core/workflow/untracked-evidence-advisory.test.ts` | modified | +15 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Hint đường dẫn dùng đúng cờ, không in lại đường dẫn tuyệt đối, không gợi ý lệnh mất an toàn hay bị cắt; advisory bằng chứng không báo nhầm với glob và dấu phẩy; hint outline chỉ điền tên symbol hợp lệ

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 20:53:58 +07:00)

## Evidence

- `check-suite` — pass (2026-12-22 20:53:58 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
