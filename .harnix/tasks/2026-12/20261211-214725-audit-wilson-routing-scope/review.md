# Khoảng tin cậy cho audit, ca near-miss routing và dòng xác nhận phạm vi

- **ID:** 20261211-214725-audit-wilson-routing-scope
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-11 21:47:25 +07:00
- **Updated:** 2026-12-11 22:01:13 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Làm số đo audit nói rõ mức nhiễu, tách một phần ca routing giữ lại, và nhắc xác nhận phạm vi trước khi sửa hàng loạt.

## Relevant paths

- `docs/AGENT_USAGE_AUDIT.md`
- `scripts/audit/rates.mjs`
- `src/skills/harnix-implement/references/brownfield.md`
- `test/workflow/audit/rates.test.ts`
- `test/workflow/skill-routing-cases.json`
- `test/workflow/skill-routing.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/rates.mjs` | modified | +19 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/references/brownfield.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/workflow/agentkit-reference-wording.test.ts` | modified | +8 / -0 |
| `test/workflow/audit/rates-wilson.test.ts` | added | - |
| `test/workflow/audit/report.test.ts` | modified | +3 / -3 |
| `test/workflow/audit/search-shapes.test.ts` | modified | +1 / -1 |
| `test/workflow/skill-routing-cases.json` | modified | +42 / -5 |
| `test/workflow/skill-routing.test.ts` | modified | +11 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Mỗi tỷ lệ của audit (scripts/audit/rates.mjs) có khoảng tin cậy Wilson 95% và nhãn within-noise khi khoảng rộng hơn 0,3; test đơn vị ghim các giá trị 1/16, 6/17, 40/362 và d=0.
- [x] `ac-2` (met): skill-routing-cases.json có thêm ít nhất 6 ca near-miss mới (shouldTrigger false) và một phần ca đánh dấu holdout được ghi chú là không dùng khi chỉnh mô tả; test ghim số ca holdout và các mức sàn vẫn đạt.
- [x] `ac-3` (met): brownfield.md có một dòng yêu cầu xác nhận phạm vi với người dùng trước khi sửa hàng loạt (đổi tên, thay thế nhiều file), test ghim dòng đó và ngân sách token không tăng.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-11 22:00:55 +07:00)
- [x] `chk-audit` (focused): Test audit gồm khoảng Wilson — pass (2026-12-11 21:53:44 +07:00)
- [x] `chk-gates` (focused): Cổng hợp đồng gồm routing và pin brownfield — pass (2026-12-11 21:53:56 +07:00)

## Evidence

- `chk-audit` — pass (2026-12-11 21:53:44 +07:00): pnpm vitest run test/workflow/audit — exit 0
- `chk-gates` — pass (2026-12-11 21:53:56 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-11 22:00:55 +07:00): pnpm test — exit 0
