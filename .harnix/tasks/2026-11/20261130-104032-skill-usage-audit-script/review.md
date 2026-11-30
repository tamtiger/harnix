# Script audit việc dùng skill từ transcript

- **ID:** 20261130-104032-skill-usage-audit-script
- **Mode:** lite
- **Epic:** 20261130-104028-skill-loading-optimization
- **Status:** completed/finishing
- **Created:** 2026-11-30 10:40:32 +07:00
- **Updated:** 2026-11-30 11:23:06 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Script audit việc dùng skill từ transcript

## Relevant paths

- `scripts/audit-skill-usage.mjs`
- `test/workflow/audit-skill-usage.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +7 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -1 |
| `package.json` | modified | +2 / -2 |
| `scripts/audit-skill-usage.mjs` | added | - |
| `src/cli-workflow-commands.ts` | modified | +8 / -2 |
| `src/commands/skills.ts` | modified | +8 / -0 |
| `src/core/workflow/exercise-advisory.ts` | modified | +11 / -1 |
| `src/core/workflow/run-check.ts` | modified | +2 / -0 |
| `src/core/workflow/skill-hints.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +10 / -3 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +8 / -8 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +11 / -11 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +12 / -4 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +9 / -9 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +12 / -11 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `test/README.md` | modified | +1 / -0 |
| `test/integration/commands/skills.test.ts` | modified | +29 / -3 |
| `test/unit/core/workflow/run-check.test.ts` | modified | +17 / -0 |
| `test/unit/core/workflow/skill-hints.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +23 / -2 |
| `test/workflow/audit-skill-usage.test.ts` | added | - |
| `test/workflow/must-load-triggers.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): scripts/audit-skill-usage.mjs [--agent <tên>] [--limit N] [--home <dir>] đọc transcript cục bộ của Claude Code, Antigravity CLI, Kiro và Codex (mỗi agent một adapter, có test với transcript giả) và in đúng một dòng JSON, mỗi agent một khối gồm số session, số lần nạp từng skill và reference, số lần nạp bị head/tail cắt, số session sửa code sản phẩm không có preflight và số session không nạp skill nào; liệt kê OpenCode và Cursor là chưa hỗ trợ kèm lý do, và đánh dấu Codex là chưa kiểm trên phiên thật
- [x] `ac-2` (met): Script chỉ đọc, không mạng, không ghi file, không in đường dẫn tuyệt đối, bỏ qua dòng hỏng, trả exit 2 khi thư mục không đọc được

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 11:22:04 +07:00)
- [x] `chk-audit` (focused): Test audit-skill-usage với transcript giả trong thư mục tạm — pass (2026-11-30 11:23:02 +07:00)

## Evidence

- `chk-audit` — pass (2026-11-30 11:23:02 +07:00): pnpm vitest run test/workflow/audit-skill-usage.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-11-30 11:22:04 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- skipped (2026-11-30 11:15:47 +07:00): Task contract revised at persisted replan: Mở rộng phạm vi từ Claude Code sang các agent khác theo yêu cầu người dùng
