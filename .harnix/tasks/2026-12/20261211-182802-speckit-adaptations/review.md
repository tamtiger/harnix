# Tiếp thu Spec Kit: clarify taxonomy, quy tắc slice và cổng go/stop trước khi lập kế hoạch

- **ID:** 20261211-182802-speckit-adaptations
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-11 18:28:02 +07:00
- **Updated:** 2026-12-11 18:42:44 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 1 | r-token: medium |

## Goal

Gộp ba cơ chế chọn lọc của github/spec-kit vào skill Harnix hiện có (grilling, plan-critique, harnix-research) dưới dạng prose trong ngân sách token, không thêm lệnh, bề mặt hay phụ thuộc mới.

## Relevant paths

- `CHANGELOG.md`
- `docs/HARNESS_RESEARCH.md`
- `docs/UPSTREAM_MAPPING.md`
- `src/skills/harnix-plan/references/grilling.md`
- `src/skills/harnix-plan/references/plan-critique.md`
- `src/skills/harnix-research/SKILL.md`
- `test/workflow/speckit-adaptations.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNESS_RESEARCH.md` | modified | +9 / -0 |
| `docs/UPSTREAM_MAPPING.md` | modified | +8 / -0 |
| `package.json` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/grilling.md` | modified | +9 / -0 |
| `src/skills/harnix-plan/references/plan-critique.md` | modified | +6 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +3 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/workflow/speckit-adaptations.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): grilling.md có bước quét mơ hồ theo taxonomy Clear/Partial/Missing, tối đa 5 câu hỏi, thứ tự ưu tiên phạm vi > bảo mật > UX > kỹ thuật, và quy tắc đoán mặc định kèm giả định ghi lại
- [x] `ac-2` (met): plan-critique.md yêu cầu mỗi slice nêu đường dẫn file, một kiểm thử độc lập và checkpoint, chỉ đánh [P] khi khác file và không phụ thuộc, hợp đồng ngoài có một chủ sở hữu kèm test âm
- [x] `ac-3` (met): harnix-research có verdict go, clarify hoặc stop cùng chi phí của việc không làm, và nghiên cứu phải phản biện ý tưởng
- [x] `ac-4` (met): Các cổng pnpm test:gates và toàn bộ suite vẫn xanh, trần token không bị nâng

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-11 18:42:23 +07:00)
- [x] `chk-speckit-refs` (focused): Test pin nội dung ba cơ chế Spec Kit trong skill — pass (2026-12-11 18:39:55 +07:00)
- [x] `chk-gates` (focused): Cổng hợp đồng nhanh: ngân sách token, nguồn skill, catalog — pass (2026-12-11 18:40:09 +07:00)

## Decisions

- **d-review** — Review nội tuyến diff prose 35 dòng: không có finding. Chưa có reviewer độc lập; test pin chỉ chứng minh từ khóa có mặt, không chứng minh agent làm theo.
  - _Why:_ Task chỉ đổi prose, đã qua gates và suite

## Residual risks

- **r-token** (medium) — Trần token của grilling, plan-critique hoặc harnix-research có thể không đủ chỗ; không được nâng trần (Mitigation: Đo trước từng slice; rút gọn hoặc tách reference mới kèm pointer và catalog)

## Evidence

- `chk-speckit-refs` — pass (2026-12-11 18:39:55 +07:00): pnpm vitest run test/workflow/speckit-adaptations.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-11 18:40:09 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-11 18:42:23 +07:00): pnpm test — exit 0
