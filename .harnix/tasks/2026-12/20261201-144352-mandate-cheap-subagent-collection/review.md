# Bắt buộc giao subagent model rẻ cho việc thu thập, model chính quyết định

- **ID:** 20261201-144352-mandate-cheap-subagent-collection
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-01 14:43:52 +07:00
- **Updated:** 2026-12-01 14:55:22 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Khi nền tảng có subagent thì việc thu thập khối lượng lớn phải giao subagent model rẻ nhất, model chính tổng hợp, quyết định và ghi trạng thái; nền tảng không có subagent thì model chính tự làm

## Relevant paths

- `AGENTS.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `scripts/audit-agent-usage.mjs`
- `src/core/workflow/finish-advice.ts`
- `src/skills/harnix-implement/SKILL.md`
- `src/skills/harnix-plan/SKILL.md`
- `src/skills/harnix-plan/references/delegation.md`
- `src/skills/harnix-review/SKILL.md`
- `test/workflow/must-load-triggers.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/metrics/compliance.mjs` | modified | +5 / -0 |
| `scripts/audit/rates.mjs` | modified | +1 / -0 |
| `src/core/workflow/skill-hints.ts` | modified | +3 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +4 / -4 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/workflow/audit/metrics.test.ts` | modified | +11 / -0 |
| `test/workflow/must-load-triggers.test.ts` | modified | +1 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): AGENTS.md và docs/HARNIX_PRD.md bỏ ràng buộc không bắt buộc subagent và nêu quy tắc mới kèm fallback
- [x] `ac-2` (met): delegation.md đổi từ tùy chọn sang bắt buộc khi nền tảng có subagent: việc giao đi, việc giữ lại ở model chính, fallback tự làm, subagent không ghi trạng thái, không commit, kết quả phải được kiểm chứng
- [x] `ac-3` (met): harnix-review nêu cách chạy hai tầng tùy chọn: subagent model rẻ thu thập chỗ nghi ngờ, model chính xác nhận từng điểm và đưa ra kết luận
- [x] `ac-4` (met): notice ở verifying/finishing của task đơn lẻ nêu harnix-review kèm cách chạy hai tầng (subagent thu thập, model chính kết luận), không đổi exit code hay TaskRecord
- [x] `ac-5` (met): harnix-plan và harnix-implement trỏ tới delegation bằng câu có MUST kèm điều kiện kích hoạt, và must-load-triggers kiểm câu đó
- [x] `ac-6` (met): audit-agent-usage in thêm số lần replan (contractRevision) trung bình mỗi task, chỉ là số đếm; tỷ lệ finish có review đã có sẵn ở finishedWithReview

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-01 14:55:11 +07:00)
- [x] `chk-gates` (focused): Test cổng hợp đồng: skill, trần token, MUST, docs — pass (2026-12-01 14:51:40 +07:00)
- [x] `chk-finish` (focused): Advisory finish và chỉ số audit — pass (2026-12-01 14:52:27 +07:00)

## Evidence

- skipped (2026-12-01 14:49:21 +07:00): Task contract revised at persisted replan: finishingSkillHints đã có sẵn nhắc review; nội dung cần đổi theo quy tắc subagent mới, không cần cơ chế phát hiện mới
- skipped (2026-12-01 14:49:22 +07:00): Task contract revised at persisted replan: finishedWithReview đã tồn tại trong scripts/audit/metrics/compliance.mjs, chỉ thiếu số replan
- `chk-gates` — pass (2026-12-01 14:51:40 +07:00): pnpm test:gates — exit 0
- `chk-finish` — pass (2026-12-01 14:52:27 +07:00): pnpm vitest run test/unit/core/workflow test/workflow/audit — exit 0
- `check-suite` — pass (2026-12-01 14:55:11 +07:00): pnpm test — exit 0
