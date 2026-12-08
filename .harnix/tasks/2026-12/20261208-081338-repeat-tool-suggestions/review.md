# Gợi ý tool từ dữ liệu task

- **ID:** 20261208-081338-repeat-tool-suggestions
- **Mode:** lite
- **Epic:** 20261208-081335-learning-repeat-tool-suggestions
- **Status:** completed/finishing
- **Created:** 2026-12-08 08:13:38 +07:00
- **Updated:** 2026-12-08 08:38:42 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Gợi ý tool từ dữ liệu task

## Relevant paths

- `src/cli-workflow-commands.ts`
- `src/commands`
- `src/core/journal`
- `test/integration/commands`
- `test/unit/core/journal`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +18 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -3 |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +1 / -0 |
| `src/commands/learning.ts` | modified | +13 / -0 |
| `src/core/doctor/finding-codes-project.ts` | modified | +1 / -0 |
| `src/core/doctor/learning-review-finding.ts` | added | - |
| `src/core/doctor/project.ts` | modified | +2 / -0 |
| `src/core/journal/learning-capture.ts` | modified | +3 / -2 |
| `src/core/journal/learning-notes.ts` | modified | +2 / -1 |
| `src/core/journal/learning-pending.ts` | added | - |
| `src/core/journal/learning-quality.ts` | modified | +11 / -0 |
| `src/core/journal/learning-similarity.ts` | modified | +21 / -0 |
| `src/core/journal/tool-suggestions-source.ts` | added | - |
| `src/core/journal/tool-suggestions.ts` | added | - |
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
| `test/integration/commands/learning.test.ts` | modified | +31 / -1 |
| `test/unit/core/doctor/learning-review-finding.test.ts` | added | - |
| `test/unit/core/journal/learning-capture.test.ts` | modified | +66 / -0 |
| `test/unit/core/journal/learning-pending.test.ts` | added | - |
| `test/unit/core/journal/learning-quality.test.ts` | modified | +19 / -1 |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +21 / -0 |
| `test/unit/core/journal/tool-suggestions-source.test.ts` | added | - |
| `test/unit/core/journal/tool-suggestions.test.ts` | added | - |
| `test/unit/core/workflow/preflight.test.ts` | modified | +16 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): commandShape chuẩn hóa một lệnh về khuôn: giữ từ khóa và cờ, thay đường dẫn hoặc giá trị bằng <arg>, và bỏ lệnh có ký tự shell hoặc dấu hiệu bí mật.
- [x] `ac-2` (met): suggestTools gợi ý kind script cho khuôn lệnh xuất hiện ở ít nhất 3 task khác nhau và chưa là script có sẵn, kind skill cho cặp khuôn cùng xuất hiện ở ít nhất 3 task; tối đa 10 gợi ý, xếp theo số task giảm dần.
- [x] `ac-3` (met): harnix learning --suggest-tools đọc các task hiện có, in một dòng JSON action suggest-tools gồm scanned và suggestions, không ghi file nào, và bị từ chối khi đi cùng cờ hành động khác.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 08:38:08 +07:00)
- [x] `check-focus` (focused): Test tập trung khuôn lệnh, gợi ý tool, nguồn task và lệnh learning — pass (2026-12-08 08:36:14 +07:00)
- [x] `check-gates` (focused): Test hợp đồng nhanh (cli-contract, golden, docs) — pass (2026-12-08 08:36:25 +07:00)

## Decisions

- **d-scope** — Gợi ý chỉ in ra (kèm bản nháp văn bản), không lưu thành note learning và không ghi file; nguồn là lệnh của check trong các task hiện có, transcript để member sau.
  - _Why:_ Tránh đổi schema candidate đã đóng băng và giữ ranh giới không ghi khi chưa có người duyệt.

## Evidence

- `check-focus` — pass (2026-12-08 08:36:14 +07:00): pnpm vitest run test/unit/core/journal/tool-suggestions.test.ts test/unit/core/journal/tool-suggestions-source.test.ts test/integration/commands/learning.test.ts — exit 0
- `check-gates` — pass (2026-12-08 08:36:25 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-08 08:38:08 +07:00): pnpm test — exit 0
