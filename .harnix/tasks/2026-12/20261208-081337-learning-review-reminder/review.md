# Nhắc duyệt learning

- **ID:** 20261208-081337-learning-review-reminder
- **Mode:** lite
- **Epic:** 20261208-081335-learning-repeat-tool-suggestions
- **Status:** completed/finishing
- **Created:** 2026-12-08 08:13:37 +07:00
- **Updated:** 2026-12-08 08:27:48 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Nhắc duyệt learning

## Relevant paths

- `src/core/doctor`
- `src/core/journal`
- `src/core/workflow`
- `test/unit/core`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -2 |
| `package.json` | modified | +1 / -1 |
| `src/core/doctor/finding-codes-project.ts` | modified | +1 / -0 |
| `src/core/doctor/learning-review-finding.ts` | added | - |
| `src/core/doctor/project.ts` | modified | +2 / -0 |
| `src/core/journal/learning-capture.ts` | modified | +3 / -2 |
| `src/core/journal/learning-notes.ts` | modified | +2 / -1 |
| `src/core/journal/learning-pending.ts` | added | - |
| `src/core/journal/learning-quality.ts` | modified | +11 / -0 |
| `src/core/journal/learning-similarity.ts` | modified | +21 / -0 |
| `src/core/workflow/preflight.ts` | modified | +5 / -1 |
| `src/core/workflow/support.ts` | modified | +17 / -0 |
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
| `test/unit/core/doctor/learning-review-finding.test.ts` | added | - |
| `test/unit/core/journal/learning-capture.test.ts` | modified | +66 / -0 |
| `test/unit/core/journal/learning-pending.test.ts` | added | - |
| `test/unit/core/journal/learning-quality.test.ts` | modified | +19 / -1 |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +21 / -0 |
| `test/unit/core/workflow/preflight.test.ts` | modified | +16 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): countReviewableLearning đếm số learning ở trạng thái hiệu lực candidate (chưa quá hạn 28 ngày) trong một thư mục journal và trả 0 khi không có journal.
- [x] `ac-2` (met): harnix doctor thêm finding learning-review-pending mức info, không fixable, khi một journal có ít nhất một candidate chờ duyệt; im lặng khi không có.
- [x] `ac-3` (met): workflow --preflight ở nextStage plan trả learningReviewHint một dòng khi có ít nhất một candidate chờ duyệt, nhắc báo người dùng chạy harnix learning --status candidate và không tự promote; không có trường này khi không có candidate.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 08:27:44 +07:00)
- [x] `check-focus` (focused): Test tập trung đếm candidate, finding doctor và hint preflight — pass (2026-12-08 08:25:51 +07:00)
- [x] `check-gates` (focused): Test hợp đồng nhanh (golden, schema, doctor codes, docs) — pass (2026-12-08 08:26:02 +07:00)

## Evidence

- `check-focus` — pass (2026-12-08 08:25:51 +07:00): pnpm vitest run test/unit/core/journal/learning-pending.test.ts test/unit/core/doctor/learning-review-finding.test.ts test/unit/core/workflow/preflight.test.ts — exit 0
- `check-gates` — pass (2026-12-08 08:26:02 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-08 08:27:44 +07:00): pnpm test — exit 0
