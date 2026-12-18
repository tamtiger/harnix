# Tool skill-scan quét skill bên thứ ba

- **ID:** 20261217-144320-skill-scan-tool
- **Mode:** full
- **Epic:** 20261217-144318-asset-review-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-17 14:43:20 +07:00
- **Updated:** 2026-12-17 16:58:50 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Tool skill-scan quét skill bên thứ ba

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +18 / -0 |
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
| `test/unit/core/tools/skill-scan.test.ts` | added | - |
| `test/unit/core/tools/text-check.test.ts` | modified | +36 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool skill-scan <path...> quét file Markdown hoặc thư mục dưới thư mục làm việc bằng đúng bộ rule của scanSkillContent (không khai báo lại), liệt kê file và tên rule, không bao giờ in nội dung; thoát 1 khi có file khớp, từ chối đường dẫn ngoài thư mục làm việc, bỏ qua symlink và file trên 256 KiB, tối đa 200 file.
- [x] `ac-2` (met): Tool mới có trong registry, scripts/audit/catalog.mjs, README.md và docs/HARNIX_PRD.md; CHANGELOG và phiên bản 2.47.0-dev.2 phản ánh; gói không thêm phụ thuộc hay tiến trình con.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 16:58:44 +07:00)
- [x] `chk-skill-scan` (focused): Unit test skill-scan — pass (2026-12-17 15:14:46 +07:00)
- [x] `chk-gates` (focused): Kiểm thử hợp đồng nhanh gồm danh mục tool và audit catalog — pass (2026-12-17 15:15:03 +07:00)

## Evidence

- `chk-skill-scan` — pass (2026-12-17 15:14:46 +07:00): pnpm exec vitest run test/unit/core/tools/skill-scan.test.ts — exit 0
- `chk-gates` — pass (2026-12-17 15:15:03 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-17 16:58:44 +07:00): pnpm test — exit 0 _(3 earlier reruns not shown; see task.json for full history)_
