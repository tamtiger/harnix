# Ba dòng kỷ luật cho skill plan, debug và security-lens

- **ID:** 20261217-144321-skill-discipline-lines
- **Mode:** full
- **Epic:** 20261217-144318-asset-review-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-17 14:43:21 +07:00
- **Updated:** 2026-12-17 17:02:51 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Ba dòng kỷ luật cho skill plan, debug và security-lens

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +24 / -0 |
| `README.md` | modified | +30 / -30 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/prompts/asset-intake-review.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `src/core/doctor/skill-content-rules.ts` | modified | +3 / -2 |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/run-summary.ts` | modified | +23 / -3 |
| `src/core/tools/skill-scan.ts` | added | - |
| `src/core/tools/text-check.ts` | modified | +6 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +3 / -2 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/tools/run-summary.test.ts` | modified | +21 / -0 |
| `test/unit/core/tools/skill-scan.test.ts` | added | - |
| `test/unit/core/tools/text-check.test.ts` | modified | +36 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Reference harnix-plan ready-review có dòng Review Focus: mỗi đầu vào hoặc kiểu lỗi mà spec ngụ ý phải gán cho một test; harnix-security-lens có dòng ghi N/A (diff không chạm) cho mục không liên quan thay vì bỏ im lặng; harnix-debug có dòng nhiều lỗi cùng lúc: gom, nhóm theo nguyên nhân, một sửa ở tầng chung, không if đặc biệt.
- [x] `ac-2` (met): Các skill sửa vẫn trong trần token, dòng phiên bản cập nhật; phát hành pre-release 2.47.0-dev.3 kèm CHANGELOG, README và PRD đồng bộ.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 17:02:43 +07:00)
- [x] `chk-gates` (focused): Kiểm thử hợp đồng nhanh gồm ngân sách token và audit tham chiếu skill — pass (2026-12-17 17:00:02 +07:00)

## Evidence

- `chk-gates` — pass (2026-12-17 17:00:02 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-17 17:02:43 +07:00): pnpm test — exit 0
