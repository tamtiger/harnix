# repo-map outline không còn kết quả rỗng hay skipped mà không nói lý do

- **ID:** 20261222-192359-repo-map-outline-dead-ends
- **Mode:** full
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 19:23:59 +07:00
- **Updated:** 2026-12-22 20:19:11 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 1 | risk-1: low |

## Goal

repo-map outline không còn kết quả rỗng hay skipped mà không nói lý do

## Relevant paths

- `AGENTS.md`
- `docs/HARNIX_PRD.md`
- `src/commands/repo-map-internal.ts`
- `src/core/repo-map/outline-body.ts`
- `src/core/repo-map/outline.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-repo-map-outline.mjs` | added | - |
| `src/commands/repo-map-internal.ts` | modified | +10 / -78 |
| `src/commands/repo-map-maintenance.ts` | added | - |
| `src/core/repo-map/outline.ts` | modified | +11 / -1 |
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
| `test/unit/commands/repo-map-maintenance.test.ts` | added | - |
| `test/unit/core/repo-map/outline.test.ts` | modified | +26 / -0 |

## Acceptance criteria

- [x] `ac-2` (met): Khi `--symbol` không khai báo trong file, kết quả có `hint` nêu lệnh `harnix repo-map --refs <name>`; khi đích là thư mục, kết quả có `hint` nói đích phải là file
- [x] `ac-3` (met): Phần tách `src/commands/repo-map-internal.ts` giữ nguyên hành vi: `behavior-snapshot.golden.json` không đổi và mỗi file trong `src/commands/` còn dưới 300 dòng code

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 20:18:28 +07:00)
- [x] `chk-outline` (focused): Unit test outline và command repo-map — pass (2026-12-22 20:15:17 +07:00)
- [x] `chk-exercise` (focused): exercise: chạy bản build trên project nháp, gọi --outline với symbol không tồn tại và đích là thư mục — pass (2026-12-22 20:16:03 +07:00)
- [x] `chk-gates` (focused): contract test nhanh — pass (2026-12-22 20:16:15 +07:00)
- [x] `check-lint` (full): lint và format — pass (2026-12-22 20:19:00 +07:00)
- [x] `check-typecheck` (full): typecheck — pass (2026-12-22 20:19:08 +07:00)

## Decisions

- **dec-1** — Không đổi --body khi thiếu cache; giữ hợp đồng PRD và hint --refresh hiện có
  - _Why:_ Không thấy lần nào trong cửa sổ audit; chỉ gặp khi tự tái hiện, và hint đã nêu lệnh sửa

## Residual risks

- **risk-1** (low) — Nguyên nhân của từng lần outline rỗng chưa được xác minh, nên hint có thể không đổi hành vi agent

## Evidence

- `chk-outline` — pass (2026-12-22 20:15:17 +07:00): pnpm exec vitest run test/unit/core/repo-map test/unit/commands — exit 0
- `chk-exercise` — pass (2026-12-22 20:16:03 +07:00): bash -c pnpm run build && node scripts/exercise-repo-map-outline.mjs — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-22 20:16:15 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-22 20:18:28 +07:00): pnpm test — exit 0
- `check-lint` — pass (2026-12-22 20:19:00 +07:00): pnpm lint — exit 0
- `check-typecheck` — pass (2026-12-22 20:19:08 +07:00): pnpm typecheck — exit 0
