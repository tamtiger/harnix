# Nhắc gộp epic thành task Full và nhắc subagent dùng repo-map

- **ID:** 20261205-171238-epic-merge-and-delegation-nudges
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-05 17:12:38 +07:00
- **Updated:** 2026-12-06 23:35:23 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 9/9 met or waived |
| Required checks | 100% | 5/5 passed |
| Residual risks | 4 | risk-reset-breaker: low, risk-version-skew: medium, risk-advisory-noise: low, risk-opencode-v2-schema: low |

## Goal

Giảm epic chia quá nhiều member Lite cùng lệnh check và việc agent không giao thu thập cho subagent dùng repo-map, bằng advisory chỉ thông tin, hint preflight/hook, và số đo audit OpenCode

## Relevant paths

- `docs`
- `scripts/audit`
- `src/configurators/claude.ts`
- `src/core/workflow/epic-size-advisory.ts`
- `src/core/workflow/preflight.ts`
- `src/core/workflow/schema.ts`
- `src/core/workflow/transition-advisories.ts`
- `src/skills/harnix-plan`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +3 / -3 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +10 / -10 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +8 / -5 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/adapters/claude.mjs` | modified | +4 / -0 |
| `scripts/audit/adapters/opencode.mjs` | added | - |
| `scripts/audit/agents.mjs` | modified | +2 / -4 |
| `scripts/audit/common.mjs` | modified | +33 / -4 |
| `scripts/audit/metrics.mjs` | modified | +2 / -0 |
| `scripts/audit/metrics/delegation.mjs` | added | - |
| `scripts/audit/metrics/navigation.mjs` | modified | +2 / -0 |
| `scripts/audit/rates.mjs` | modified | +3 / -0 |
| `scripts/audit/run.mjs` | modified | +20 / -6 |
| `src/cli-hints.ts` | modified | +27 / -5 |
| `src/commands/pretool-hint.ts` | modified | +13 / -0 |
| `src/configurators/claude.ts` | modified | +1 / -1 |
| `src/core/epics/members.ts` | modified | +17 / -0 |
| `src/core/workflow/delegation-hint.ts` | added | - |
| `src/core/workflow/epic-merge-advisory.ts` | added | - |
| `src/core/workflow/init-task.ts` | modified | +4 / -0 |
| `src/core/workflow/preflight.ts` | modified | +4 / -0 |
| `src/core/workflow/schema.ts` | modified | +1 / -1 |
| `src/core/workflow/task-cluster-advisory.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +11 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +8 / -0 |
| `src/skills/harnix-plan/references/epic.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/integration/scenarios/cli-workflow.test.ts` | modified | +1 / -0 |
| `test/platform/claude-global.test.ts` | modified | +2 / -2 |
| `test/platform/settings-json-fidelity.test.ts` | modified | +6 / -3 |
| `test/support/audit-fixtures.ts` | modified | +56 / -0 |
| `test/support/audit-modules.ts` | modified | +13 / -3 |

_(13 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Khi một member epic vào ready/ready và epic có từ 3 member chưa hủy mà mọi member khai cùng một lệnh required check (hoặc mỗi member chỉ có tối đa 1 tiêu chí), transition in notice khuyên gộp thành một task Full nhiều tiêu chí; advisory chỉ thông tin, không đổi valid, exit code hay TaskRecord
- [x] `ac-2` (met): workflow --init in notice khi đã có từ 2 task khác chưa kết thúc, không thuộc epic, tạo trong 24 giờ và trùng tiêu đề từ 2 từ khóa trở lên, nhắc dùng một Full task hoặc epic; chỉ thông tin
- [x] `ac-3` (met): harnix-plan SKILL.md và reference epic nêu phép thử một câu: epic chỉ khi member khác lệnh check, cwd, rủi ro hoặc thứ tự, còn cùng lệnh thì một Full nhiều tiêu chí; token-budgets.json không bị nâng
- [x] `ac-4` (met): workflow --preflight in thêm một dòng cố định delegationHint nhắc giao việc thu thập hàng loạt cho subagent model rẻ kèm harnix skill harnix-plan --reference delegation; schema và golden đổi đúng chuỗi mới
- [x] `ac-5` (met): Reference delegation mở đầu bằng khối preamble ba dòng để dán vào prompt subagent (dùng harnix repo-map trước khi đọc file, chỉ đọc, trả file:line), và một test ghim khối đó
- [x] `ac-6` (met): Lỗi --brief trên harnix pause và repo-map, status --inspect, và --refs với giá trị không phải identifier mỗi lỗi có hint nêu lệnh hoặc cờ đúng
- [x] `ac-7` (met): scripts/audit-agent-usage.mjs có adapter OpenCode đọc SQLite chỉ-đọc qua node:sqlite và các chỉ số subagentPromptHasRepoMap, childRepoMapShare, mainBulkReads, delegationRefLoaded, epicMembersPerCommand; đầu ra chỉ số đếm, catalog và test riêng tư vẫn xanh
- [x] `ac-8` (met): README, AGENTS.md, docs workflow/PRD/AGENT_USAGE_AUDIT, template workflow.md (selfhost:sync), CHANGELOG và version bump patch 2.41.7 đồng bộ với thay đổi
- [x] `ac-9` (met): Hook PreToolUse của Claude có thêm matcher cho công cụ subagent và in một nhắc preamble tĩnh qua additionalContext; không chặn, không giữ trạng thái, im lặng ngoài dự án đã khởi tạo

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-06 23:35:09 +07:00)
- [x] `chk-advisories` (focused): advisory epic, notice init, delegationHint và hint lỗi — pass (2026-12-06 23:32:27 +07:00)
- [x] `chk-hook` (focused): hook PreToolUse subagent và khối preamble — pass (2026-12-06 23:32:44 +07:00)
- [x] `chk-skill-gates` (focused): test:gates: ngân sách token, routing, docs, golden — pass (2026-12-06 23:31:36 +07:00)
- [x] `chk-audit` (focused): adapter OpenCode và chỉ số audit — pass (2026-12-06 23:31:25 +07:00)

## Decisions

- **trace-door** — Hai cửa: mọi thay đổi là advisory/hint/script, một lần revert khôi phục toàn bộ; không có dữ liệu hay contract công khai bị đổi
  - _Why:_ Notice stderr và một dòng preflight thêm vào; không đổi TaskRecord nên không phải cửa một chiều
- **dec-notice-only** — Epic cùng lệnh check chỉ nhận notice, không từ chối; không nâng trần token; adapter OpenCode dùng node:sqlite chỉ-đọc
  - _Why:_ Người dùng bảo tạo task mà không chọn khác; các mặc định này là đề xuất đã nêu trước đó
- **step-0-cli-version** — Bước 0 không kiểm được bryo/retails trong phiên này (không có repo); harnix trên PATH là 2.41.6, thấp hơn project 2.41.7 nên cần build và cài lại CLI để dùng hành vi mới, không tự cài khi chưa có phép.
  - _Why:_ Plan yêu cầu kiểm tra repo ngoài; không có nên ghi nhận là chưa xác minh. Version skew không chặn task vì preflight/hook nằm trong package.

## Residual risks

- **risk-reset-breaker** (low) — Agent OpenCode đã chạy --reset-breaker hai lần mà không thấy câu cấp quyền của người dùng trong transcript; chưa xác minh, nằm ngoài phạm vi task
- **risk-version-skew** (medium) — Phát hiện từ session có thể bị lệch vì harnix trên PATH cũ hơn 2.41.6; bước 0 của plan kiểm tra trước khi tin các tỷ lệ
- **risk-advisory-noise** (low) — Advisory gộp epic báo nhầm epic chính đáng (member khác nhau nhưng cùng lệnh test gốc). Tripwire: notice xuất hiện ở epic có member khác cwd hoặc khác rủi ro. Mitigation: chỉ tính lệnh required focused giống hệt và bỏ qua member khác cwd. Stop: nếu test với epic retails v2-preact-portal báo nhầm thì thu hẹp quy tắc
- **risk-opencode-v2-schema** (low) — Adapter OpenCode chỉ đọc bảng session/part cũ; session chỉ có trong session_v2/session_message có thể bị bỏ sót.

## Evidence

- `chk-advisories` — pass (2026-12-06 23:32:27 +07:00): pnpm exec vitest run test/unit/core/workflow test/unit/commands test/unit/cli-hints.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-hook` — pass (2026-12-06 23:32:44 +07:00): pnpm exec vitest run test/platform/claude-global.test.ts test/unit/commands — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-audit` — pass (2026-12-06 23:31:25 +07:00): pnpm exec vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-skill-gates` — pass (2026-12-06 23:31:36 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-06 23:35:09 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
