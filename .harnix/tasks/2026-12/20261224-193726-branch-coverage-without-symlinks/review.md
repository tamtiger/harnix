# Coverage branches đạt sàn khi máy không tạo được symlink

- **ID:** 20261224-193726-branch-coverage-without-symlinks
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-24 19:37:26 +07:00
- **Updated:** 2026-12-24 19:44:53 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 4/4 passed |

## Goal

pnpm test đạt sàn coverage trên máy Windows không có quyền tạo symlink file, và tài liệu nêu đúng sàn hiện hành

## Relevant paths

- `docs/IMPLEMENTATION_PLAN.md`
- `test/README.md`
- `test/unit/core/spec/project-skills.test.ts`
- `test/unit/utils/atomic-write.test.ts`
- `test/unit/utils/paths.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `test/README.md` | modified | +2 / -2 |
| `test/unit/core/spec/project-skills.test.ts` | modified | +61 / -0 |
| `test/unit/utils/atomic-write.test.ts` | modified | +22 / -0 |
| `test/unit/utils/paths.test.ts` | modified | +27 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): pnpm test thoát 0 với sàn coverage giữ nguyên trên máy không tạo được symlink file
- [x] `ac-2` (met): docs/IMPLEMENTATION_PLAN.md và test/README.md nêu đúng sàn coverage trong vitest.config.ts

## Required checks

- [x] `chk-cov` (focused): chk-cov — pass (2026-12-24 19:39:11 +07:00)
- [x] `chk-gates` (focused): chk-gates — pass (2026-12-24 19:39:20 +07:00)
- [x] `chk-suite` (full): chk-suite — pass (2026-12-24 19:44:11 +07:00)
- [x] `chk-lint` (full): chk-lint — pass (2026-12-24 19:41:48 +07:00)

## Decisions

- **link-free-coverage** — Nhánh chống thoát thư mục gốc được test bằng junction thư mục, vì symlink file cần quyền riêng trên Windows và làm coverage phụ thuộc vào máy.
  - _Why:_ Sàn coverage không còn phụ thuộc quyền tạo symlink của terminal.

## Evidence

- `chk-cov` — pass (2026-12-24 19:39:11 +07:00): pnpm exec vitest run test/unit/core/spec/project-skills.test.ts test/unit/utils — exit 0
- `chk-gates` — pass (2026-12-24 19:39:20 +07:00): pnpm test:gates — exit 0
- `chk-lint` — pass (2026-12-24 19:41:48 +07:00): pnpm lint — exit 0
- `chk-suite` — pass (2026-12-24 19:44:11 +07:00): pnpm test — exit 0
