# Phát hiện lặp trong transcript session

- **ID:** 20261208-081339-session-repeat-audit
- **Mode:** lite
- **Epic:** 20261208-081335-learning-repeat-tool-suggestions
- **Status:** completed/finishing
- **Created:** 2026-12-08 08:13:39 +07:00
- **Updated:** 2026-12-08 10:53:35 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |
| Residual risks | 2 | r-opposite: low, r-review-leftovers: low |

## Goal

Phát hiện lặp trong transcript session

## Relevant paths

- `docs/AGENT_USAGE_AUDIT.md`
- `scripts/audit`
- `scripts/audit-agent-usage.mjs`
- `test/workflow/audit`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -3 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit-agent-usage.mjs` | modified | +1 / -0 |
| `scripts/audit/metrics/repeats.mjs` | added | - |
| `scripts/audit/run.mjs` | modified | +5 / -0 |
| `src/cli-workflow-commands.ts` | modified | +1 / -0 |
| `src/commands/learning.ts` | modified | +13 / -0 |
| `src/core/doctor/finding-codes-project.ts` | modified | +1 / -0 |
| `src/core/doctor/learning-review-finding.ts` | added | - |
| `src/core/doctor/project.ts` | modified | +2 / -0 |
| `src/core/journal/learning-capture.ts` | modified | +3 / -2 |
| `src/core/journal/learning-notes.ts` | modified | +2 / -1 |
| `src/core/journal/learning-pending.ts` | added | - |
| `src/core/journal/learning-quality.ts` | modified | +10 / -0 |
| `src/core/journal/learning-similarity.ts` | modified | +38 / -0 |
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
| `test/unit/core/journal/learning-quality.test.ts` | modified | +23 / -1 |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +39 / -0 |
| `test/unit/core/journal/tool-suggestions-source.test.ts` | added | - |
| `test/unit/core/journal/tool-suggestions.test.ts` | added | - |
| `test/unit/core/workflow/preflight.test.ts` | modified | +16 / -0 |
| `test/workflow/audit/repeats.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): scripts/audit-agent-usage.mjs --repeats thêm vào báo cáo của mỗi agent mảng repeats: các khuôn lệnh shell (tối đa 3 từ đầu, phần còn lại thành <arg>) lặp ở ít nhất 3 session Harnix khác nhau, kèm số session, tối đa 10, xếp theo số session giảm dần.
- [x] `ac-2` (met): Không có --repeats thì báo cáo không có trường repeats; với --repeats báo cáo không chứa cờ, đường dẫn hay giá trị của lệnh; chuỗi lệnh nối bằng &&, ||, | hoặc ; được tách thành từng đoạn và mỗi đoạn được chuẩn hóa riêng (đoạn còn ký tự shell bị bỏ); các lệnh harnix, cd, ls, cat, echo bị bỏ qua.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 10:53:23 +07:00)
- [x] `check-focus` (focused): Test tập trung bộ audit (repeats, privacy, report, catalog) — pass (2026-12-08 08:54:04 +07:00)

## Decisions

- **d-privacy** — Khuôn lệnh chỉ giữ tối đa 3 từ đầu hợp lệ, mọi cờ và giá trị thành <arg>; logic chuẩn hóa nhân bản gọn từ src/core/journal/tool-suggestions.ts vì script audit chạy độc lập, không import src.
  - _Why:_ Báo cáo audit vốn chỉ chứa số đếm; không để cờ riêng tư lọt vào.

## Residual risks

- **r-opposite** (low) — Gộp theo Jaccard vẫn có thể ghép hai note trái nghĩa không chứa từ phủ định (trước/sau khi merge, bật/tắt); chỉ chặn bước promote thủ công.
- **r-review-leftovers** (low) — Review epic để lại: doctor đếm journal của mọi developer trong khi harnix learning chỉ liệt kê developer trong config; gợi ý skill ghép cặp có thể nhiễu; repeats tính theo từng agent; khuôn lệnh vẫn là heuristic nên còn nhiễu.

## Evidence

- skipped (2026-12-08 08:42:24 +07:00): Task contract revised at persisted replan: Chạy thật trên transcript Claude cho repeats rỗng vì hầu hết lệnh là chuỗi nối; cần tách đoạn.
- `check-focus` — pass (2026-12-08 08:54:04 +07:00): pnpm vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-08 10:53:23 +07:00): pnpm test — exit 0 _(3 earlier reruns not shown; see task.json for full history)_
