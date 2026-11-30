# Chống cắt cụt skill khi nạp

- **ID:** 20261130-104029-skill-truncation-guard
- **Mode:** lite
- **Epic:** 20261130-104028-skill-loading-optimization
- **Status:** completed/finishing
- **Created:** 2026-11-30 10:40:29 +07:00
- **Updated:** 2026-11-30 10:54:13 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Chống cắt cụt skill khi nạp

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +8 / -2 |
| `src/commands/skills.ts` | modified | +8 / -0 |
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

## Acceptance criteria

- [x] `ac-1` (met): harnix skill <name> --raw (workflow, technique, project) kết thúc bằng một dòng cố định -- end of skill --, và reference in ra cũng có dòng đó, để nhận ra bản bị cắt
- [x] `ac-2` (met): Mỗi SKILL.md workflow (plan, implement, verify, debug, review, research) có bản đồ nạp 4-6 dòng tình huống → lệnh ở đầu, mọi con trỏ skill/reference từng nằm ở đuôi vẫn còn, và mọi trần token trong token-budgets.json không tăng
- [x] `ac-3` (met): Dòng token economy trong activation.ts nêu rõ harnix skill --raw và --reference không bị head hay tail; hash template và platform rules đồng bộ

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 10:54:08 +07:00)
- [x] `chk-gates` (focused): Contract test skill, ngân sách token và footer end-of-skill — pass (2026-11-30 10:51:59 +07:00)

## Evidence

- `chk-gates` — pass (2026-11-30 10:51:59 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-11-30 10:54:08 +07:00): pnpm test — exit 0
