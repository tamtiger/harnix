# Bổ sung chi phí subagent và file mẫu vào skill

- **ID:** 20261130-102534-skill-subagent-cost-golden-samples
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-11-30 10:25:34 +07:00
- **Updated:** 2026-11-30 10:29:19 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Thêm mục chi phí subagent vào harnix-review multi-lens và mục file mẫu (golden samples) vào harnix-implement brownfield

## Relevant paths

- `src/skills/harnix-implement/references/brownfield.md`
- `src/skills/harnix-review/references/multi-lens.md`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/references/brownfield.md` | modified | +2 / -0 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/references/multi-lens.md` | modified | +4 / -0 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): multi-lens.md có mục chi phí subagent: không spawn cho diff nhỏ, ghim model rẻ thay vì inherit, mỗi subagent tốn cold-start nên chỉ dùng khi diff rộng
- [x] `ac-2` (met): brownfield.md có mục file mẫu: đọc vài file mẫu do người dùng nêu trong guide hoặc learned.md thay vì đọc mò nhiều file, không tự bịa file mẫu

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 10:28:26 +07:00)
- [x] `chk-gates` (focused): Contract test skill và ngân sách token — pass (2026-11-30 10:26:30 +07:00)

## Evidence

- `chk-gates` — pass (2026-11-30 10:26:30 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-11-30 10:28:26 +07:00): pnpm test — exit 0
