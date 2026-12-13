# Hook nhắc harnix tool guard đúng lúc lệnh phá hủy

- **ID:** 20261213-201517-tool-adoption-hints
- **Mode:** full
- **Epic:** 20261213-201514-agent-experience-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-13 20:15:17 +07:00
- **Updated:** 2026-12-13 22:54:07 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-guard-noise: low, r-hook-cost: low |

## Goal

Trong 3 session audit chưa có lần agent nào tự gọi harnix tool để làm việc thật vì không nơi nào nhắc tới (chỉ một dòng trong workflow.md đã sát trần token); hook PreToolUse nhắc harnix tool guard khi lệnh Bash hoặc PowerShell khớp một rule guard, không chạy gì và không chặn.

## Relevant paths

- `AGENTS.md`
- `docs/HARNIX_PRD.md`
- `src/commands/pretool-hint.ts`
- `src/core/tools/guard-rules.ts`
- `src/core/tools/guard.ts`
- `test/unit/commands/pretool-hint.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +18 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/metrics/skills.mjs` | modified | +32 / -3 |
| `src/commands/pretool-guard.ts` | added | - |
| `src/commands/pretool-hint.ts` | modified | +17 / -2 |
| `src/commands/workflow-flag-owners.ts` | modified | +4 / -0 |
| `src/commands/workflow-flags.ts` | modified | +7 / -4 |
| `src/core/verification/input-digest.ts` | modified | +4 / -1 |
| `src/core/workflow/plan-check-notice.ts` | added | - |
| `src/core/workflow/preflight.ts` | modified | +7 / -0 |
| `src/core/workflow/remove-check.ts` | modified | +4 / -1 |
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
| `test/integration/commands/workflow-flag-owners.test.ts` | added | - |
| `test/integration/commands/workflow-handlers.test.ts` | modified | +5 / -1 |
| `test/unit/commands/pretool-guard.test.ts` | added | - |
| `test/unit/commands/pretool-hint.test.ts` | modified | +76 / -1 |
| `test/unit/core/workflow/evidence-flags.test.ts` | modified | +13 / -0 |
| `test/unit/core/workflow/plan-check-notice.test.ts` | added | - |
| `test/workflow/architecture.test.ts` | modified | +13 / -0 |
| `test/workflow/audit/metrics-accuracy.test.ts` | modified | +3 / -1 |
| `test/workflow/audit/metrics.test.ts` | modified | +2 / -1 |
| `test/workflow/audit/skill-cut.test.ts` | added | - |
| `test/workflow/behavior-snapshot.golden.json` | modified | +3 / -2 |
| `test/workflow/preflight-await-hint.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Hook PreToolUse (nền tảng claude, công cụ Bash hoặc PowerShell) in đúng một dòng nhắc tĩnh bắt đầu bằng 'Harnix:' nêu 'harnix tool guard --command <lệnh>' khi lệnh khớp một rule của guard (xóa đệ quy gốc hoặc home, git push --force, git reset --hard, git clean -f, ghi đè đĩa, tải về rồi chạy, DROP, TRUNCATE, DELETE hoặc UPDATE không WHERE); dòng nhắc không chứa chữ nào của lệnh, exit code 0 và lệnh vẫn được phép chạy.
- [x] `ac-2` (met): Hook im lặng (không in gì, exit code 0) với lệnh không khớp rule guard ('rm -rf ./dist', 'git status', 'git push origin main'), với lệnh đã là 'harnix tool guard ...', khi công cụ không phải Bash hoặc PowerShell, và ngoài dự án Harnix đã khởi tạo.
- [x] `ac-3` (met): Các rule dùng để nhắc là cùng GUARD_RULES mà 'harnix tool guard' dùng (một nguồn duy nhất, không sao chép regex); test đưa một lệnh bị guard deny vào hook và thấy nhắc, và một lệnh guard allow thì im lặng; test kiến trúc xác nhận src/commands/pretool-hint.ts không import node:child_process, node:net hay fetch.
- [x] `ac-4` (met): Không đổi matcher 'Grep|Bash|PowerShell|Task|Agent' trong cấu hình hook Claude (setup/update --global không ghi lại file settings.json khi đã cài), không đổi workflow.md, khối luôn nạp hay trần trong token-budgets.json; docs/HARNIX_PRD.md và AGENTS.md mô tả nhánh nhắc guard và cách đo (use.tools.guard của audit trước và sau).

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-13 22:51:32 +07:00)
- [x] `chk-tool-hint` (focused): Test hook PreToolUse, guard và kiến trúc — pass (2026-12-13 22:45:38 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh (CLI, tài liệu, golden, ngân sách token) — pass (2026-12-13 22:46:06 +07:00)
- [x] `check-static` (full): Lint (prettier và eslint) trên mã và test — pass (2026-12-13 22:53:49 +07:00)

## Decisions

- **d-guard-only** — Chỉ thêm nhắc cho guard ở member này; precommit, redact, text-check, browser chờ số đo use.tools sau vài chục session.
  - _Why:_ Guard là tool duy nhất có tín hiệu rõ từ chính lệnh (rule thuần, không ngữ cảnh); nhắc precommit ở mọi git commit sẽ ồn và hook không giữ trạng thái. workflow.md đã 2490/2500 token nên không thêm dòng ở đó.
- **trace-door** — Cửa hai chiều: git revert; Full vì chạm hook PreToolUse (bề mặt CLI) và ranh giới tiến trình của tool.
  - _Why:_ Không đổi schema, dữ liệu hay mã thoát.

## Residual risks

- **r-guard-noise** (low) — Tripwire: nhắc guard xuất hiện ở lệnh vô hại hoặc quá nhiều lần trong một session. Mitigation: dùng nguyên GUARD_RULES (không thêm rule), test im lặng cho lệnh an toàn. Stop condition: advisoryFollowed không tăng và agent bỏ qua nhắc sau vài chục session thì gỡ nhánh này.
- **r-hook-cost** (low) — Tripwire: hook PreToolUse chậm hơn rõ rệt khi chạy rule trên mọi lệnh Bash. Mitigation: rule là biểu thức thuần, chạy sau các nhánh rẻ hơn (pipe skill, repo-map), chỉ khi tool là Bash hoặc PowerShell. Stop condition: bài kiểm thời gian của hook vượt ngưỡng hiện có thì tách nhánh và replan.

## Evidence

- `chk-tool-hint` — pass (2026-12-13 22:45:38 +07:00): pnpm vitest run test/unit/commands/pretool-hint.test.ts test/unit/core/tools/guard.test.ts test/unit/commands/internal-context-cli.test.ts test/workflow/architecture.test.ts — exit 0
- `chk-gates` — pass (2026-12-13 22:46:06 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-13 22:51:32 +07:00): pnpm test — exit 0
- `check-static` — pass (2026-12-13 22:53:49 +07:00): pnpm lint — exit 0
