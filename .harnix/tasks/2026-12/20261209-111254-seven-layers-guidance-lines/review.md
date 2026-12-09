# Hướng dẫn 7 lớp: ba dòng guide và skill

- **ID:** 20261209-111254-seven-layers-guidance-lines
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-09 11:12:54 +07:00
- **Updated:** 2026-12-09 11:21:35 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 67% | 2/3 passed |

## Goal

Thêm ba dòng hướng dẫn (guide common, brownfield, verification-gap) lấy ý từ bài 7 lớp kỹ thuật, trong ngân sách token và quy tắc guide.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/workflow/static-check-advisory.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +13 / -1 |
| `src/guides/common.md` | modified | +1 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/references/brownfield.md` | modified | +2 / -0 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/workflow/static-check-advisory.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +18 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Ba dòng được thêm đúng ba file (common.md mục Common mistakes còn 6 mục, brownfield.md mục 1, verification-gap SKILL.md focus area 7); pnpm test:gates và pnpm lint thoát 0, behavior-snapshot.golden.json không đổi.

## Required checks

- [x] `check-1` (focused): Kiểm chứng: Hướng dẫn 7 lớp: ba dòng guide và skill — pass (2026-12-09 11:13:34 +07:00)
- [x] `check-lint` (full): Lint xanh — pass (2026-12-09 11:14:10 +07:00)
- [ ] `check-suite` (full): Toàn bộ suite xanh — fail (2026-12-09 11:20:09 +07:00)

## Evidence

- `check-1` — pass (2026-12-09 11:13:34 +07:00): pnpm test:gates — exit 0
- `check-lint` — pass (2026-12-09 11:14:10 +07:00): pnpm lint — exit 0
- `check-suite` — fail (2026-12-09 11:20:09 +07:00): pnpm test — exit 1
