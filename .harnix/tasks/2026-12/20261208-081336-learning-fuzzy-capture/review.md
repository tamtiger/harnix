# Gộp và lọc ghi chú learning

- **ID:** 20261208-081336-learning-fuzzy-capture
- **Mode:** lite
- **Epic:** 20261208-081335-learning-repeat-tool-suggestions
- **Status:** completed/finishing
- **Created:** 2026-12-08 08:13:36 +07:00
- **Updated:** 2026-12-08 08:21:58 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Gộp và lọc ghi chú learning

## Relevant paths

- `src/core/journal`
- `test/unit/core/journal`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/journal/learning-capture.ts` | modified | +3 / -2 |
| `src/core/journal/learning-notes.ts` | modified | +2 / -1 |
| `src/core/journal/learning-quality.ts` | modified | +11 / -0 |
| `src/core/journal/learning-similarity.ts` | modified | +21 / -0 |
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
| `test/unit/core/journal/learning-capture.test.ts` | modified | +66 / -0 |
| `test/unit/core/journal/learning-quality.test.ts` | modified | +19 / -1 |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +21 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Hai ghi chú gần giống nhau (Jaccard từ 0.6) đến từ hai task khác nhau được gộp vào một candidate với hai nguồn, thay vì tạo hai draft riêng; ghi chú khác nghĩa vẫn tách riêng.
- [x] `ac-2` (met): Ghi chú chỉ là dấu vết của task (bắt đầu bằng hoặc chứa Tripwire:, Stop condition:, Mitigation:, hoặc nói về bump version/CHANGELOG) không được capture thành learning.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 08:21:32 +07:00)
- [x] `check-focus` (focused): Test tập trung learning capture, similarity, quality — pass (2026-12-08 08:19:33 +07:00)

## Evidence

- `check-focus` — pass (2026-12-08 08:19:33 +07:00): pnpm vitest run test/unit/core/journal/learning-capture.test.ts test/unit/core/journal/learning-similarity.test.ts test/unit/core/journal/learning-quality.test.ts — exit 0
- `check-suite` — pass (2026-12-08 08:21:32 +07:00): pnpm test — exit 0
