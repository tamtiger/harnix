# Advisory static-check tại ready/ready

- **ID:** 20261209-103454-static-check-advisory
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-09 10:34:54 +07:00
- **Updated:** 2026-12-09 10:51:25 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 67% | 2/3 passed |

## Goal

Nhắc (không chặn) khi dự án có lệnh lint hoặc typecheck mà task chưa có required check nào chạy chúng.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/workflow/static-check-advisory.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +13 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/workflow/static-check-advisory.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +18 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Tại ready/ready, khi verify-plan có lint hoặc typecheck chỉ-đọc mà không required check nào chứa lệnh đó, advisory nêu lệnh còn thiếu; im lặng khi đã có check, khi lệnh ghi file hoặc khi không có lệnh.

## Required checks

- [x] `check-1` (focused): Kiểm chứng: Advisory static-check tại ready/ready — pass (2026-12-09 10:51:20 +07:00)
- [ ] `check-suite` (full): Toàn bộ suite xanh — fail (2026-12-09 10:50:08 +07:00)
- [x] `check-lint` (full): Lint xanh — pass (2026-12-09 10:51:16 +07:00)

## Evidence

- `check-1` — pass (2026-12-09 10:51:20 +07:00): pnpm vitest run test/unit/core/workflow/static-check-advisory.test.ts test/unit/core/workflow/transition-advisories.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — fail (2026-12-09 10:50:08 +07:00): pnpm test — exit 1 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-09 10:51:16 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
