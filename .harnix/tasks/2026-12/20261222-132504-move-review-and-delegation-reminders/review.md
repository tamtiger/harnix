# Đưa lời nhắc skill, reference, tool và uỷ thác về đúng thời điểm

- **ID:** 20261222-132504-move-review-and-delegation-reminders
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-22 13:25:04 +07:00
- **Updated:** 2026-12-22 16:48:47 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 5/5 passed |

## Goal

Đưa lời nhắc review và uỷ thác về đúng thời điểm

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `docs/HARNIX_WORKFLOW.md`
- `package.json`
- `scripts/audit/**`
- `src/core/tools/**`
- `src/core/workflow/**`
- `src/skills/**`
- `test/**`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +5 / -13 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +3 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/prompts/agent-usage-audit-and-refactor.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/metrics/compliance.mjs` | modified | +6 / -6 |
| `src/core/tools/args.ts` | modified | +1 / -1 |
| `src/core/tools/redact.ts` | modified | +3 / -1 |
| `src/core/workflow/delegation-hint.ts` | modified | +1 / -1 |
| `src/core/workflow/diff-size-advisory.ts` | modified | +25 / -0 |
| `src/core/workflow/path-list.ts` | modified | +2 / -1 |
| `src/core/workflow/skill-hints.ts` | modified | +27 / -7 |
| `src/core/workflow/technique-triggers.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +18 / -5 |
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
| `test/unit/core/workflow/delegation-hint.test.ts` | modified | +1 / -1 |
| `test/unit/core/workflow/path-list.test.ts` | modified | +6 / -3 |
| `test/unit/core/workflow/skill-hints.test.ts` | modified | +34 / -6 |
| `test/unit/core/workflow/technique-triggers.test.ts` | added | - |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +43 / -6 |
| `test/workflow/audit/usage-counting.test.ts` | modified | +11 / -7 |
| `test/workflow/behavior-snapshot.golden.json` | modified | +3 / -3 |

## Acceptance criteria

- [x] `ac-1` (met): Task đơn lẻ thấy lời nhắc review ở một lệnh chạy trước lệnh finish, kể cả khi finish bằng `--run-checks ... --finish`; member của epic không thấy; lời nhắc không in hai lần
- [x] `ac-2` (met): `delegationHint` của `--preflight` nêu prompt cho subagent phải ghi lệnh `harnix repo-map` đầu tiên, vẫn là một dòng và không trần token nào tăng
- [x] `ac-3` (met): `--transition ready/ready` (kể cả `--dry-run`) nêu lệnh nạp skill kỹ thuật khớp task (`migration-safety`, `security-lens`, `sequential-thinking`, `arch-review`), xét cả tiêu chí và `relevantPaths` chứ không chỉ title và goal; task không khớp thì không có dòng nào
- [x] `ac-4` (met): Vào `in_progress/implementing` khi `relevantPaths` rỗng vẫn thấy lời nhắc `harnix skill harnix-implement --reference brownfield`
- [x] `ac-5` (met): Vào `verifying/finishing` khi cây làm việc có file đổi ngoài `.harnix` thì có một advisory nêu `harnix tool precommit`; không có file đổi hoặc không có Git thì im lặng
- [x] `ac-6` (met): `docs/AGENT_USAGE_AUDIT.md` ghi mốc tuần 15–22/12 để đo lại: tỷ lệ subagent dùng `repo-map` 0/162, `brownfield` nạp đúng lúc 3/9, số lần nạp từng skill ngoài workflow
- [x] `ac-7` (met): Bộ đo chỉ bỏ lần sửa nghĩa vụ khi kết quả đầu tiên báo checkpoint planning; lần replan (kể cả status planning) và lệnh nối nhiều bước vẫn được đếm đúng

## Required checks

- [x] `check-suite` (full): Toàn bộ suite — pass (2026-12-22 16:48:41 +07:00)
- [x] `chk-hints` (focused): Test lời nhắc và ngân sách token — pass (2026-12-22 16:44:44 +07:00)
- [x] `chk-replan` (focused): Test bộ đo audit — pass (2026-12-22 16:30:42 +07:00)
- [x] `check-lint` (full): check-lint — pass (2026-12-22 16:45:51 +07:00)
- [x] `check-typecheck` (full): check-typecheck — pass (2026-12-22 16:44:58 +07:00)

## Evidence

- `chk-hints` — pass (2026-12-22 16:44:44 +07:00): pnpm exec vitest run skill-hints transition-advisories delegation-hint preflight instruction-budget — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-replan` — pass (2026-12-22 16:30:42 +07:00): pnpm exec vitest run test/workflow/audit — exit 0
- `check-suite` — pass (2026-12-22 16:48:41 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-22 16:45:51 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-22 16:44:58 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
