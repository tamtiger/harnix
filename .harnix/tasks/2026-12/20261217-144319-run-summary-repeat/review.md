# run-summary lặp lại và quy tắc bằng chứng flaky

- **ID:** 20261217-144319-run-summary-repeat
- **Mode:** full
- **Epic:** 20261217-144318-asset-review-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-17 14:43:19 +07:00
- **Updated:** 2026-12-17 15:12:45 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

run-summary lặp lại và quy tắc bằng chứng flaky

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +30 / -30 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/prompts/asset-intake-review.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/core/doctor/skill-content-rules.ts` | modified | +3 / -2 |
| `src/core/tools/run-summary.ts` | modified | +23 / -3 |
| `src/core/tools/text-check.ts` | modified | +6 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/tools/run-summary.test.ts` | modified | +21 / -0 |
| `test/unit/core/tools/text-check.test.ts` | modified | +36 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool run-summary --repeat <n> (n nguyên từ 1 đến 10) chạy cùng một lệnh n lần tuần tự và trả thêm runs, failures và exitCodes; không có --repeat thì đầu ra giữ nguyên như cũ; n ngoài khoảng bị từ chối kèm hint.
- [x] `ac-2` (met): Skill harnix-flaky-test có một quy tắc: không gọi một lỗi là baseline hay flaky khi chưa có output của chính test đó trên commit nền, và với nghi ngờ flaky phải chạy N lần rồi báo dạng N/M đỏ; skill vẫn trong ngân sách token và qua test:gates.
- [x] `ac-3` (met): README.md và docs/HARNIX_PRD.md nêu --repeat; CHANGELOG và phiên bản pre-release 2.47.0-dev.1 phản ánh thay đổi.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 15:12:33 +07:00)
- [x] `chk-repeat` (focused): Unit test run-summary --repeat — pass (2026-12-17 15:08:32 +07:00)
- [x] `chk-gates` (focused): Kiểm thử hợp đồng nhanh gồm ngân sách token skill — pass (2026-12-17 15:09:34 +07:00)

## Evidence

- `chk-repeat` — pass (2026-12-17 15:08:32 +07:00): pnpm exec vitest run test/unit/core/tools/run-summary.test.ts — exit 0
- `chk-gates` — pass (2026-12-17 15:09:34 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-17 15:12:33 +07:00): pnpm test — exit 0
