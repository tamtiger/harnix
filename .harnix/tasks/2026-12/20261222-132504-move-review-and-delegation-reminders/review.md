# Đưa lời nhắc skill, reference, tool và uỷ thác về đúng thời điểm

- **ID:** 20261222-132504-move-review-and-delegation-reminders
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** planning/planning
- **Created:** 2026-12-22 13:25:04 +07:00
- **Updated:** 2026-12-22 13:54:10 +07:00

**Verdict:** PENDING — 0/6 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/6 met or waived |
| Required checks | 0% | 0/2 passed |

## Goal

Đưa lời nhắc review và uỷ thác về đúng thời điểm

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `docs/HARNIX_WORKFLOW.md`
- `package.json`
- `src/core/workflow/delegation-hint.ts`
- `src/core/workflow/preflight.ts`
- `src/core/workflow/skill-hints.ts`
- `src/core/workflow/transition-advisories.ts`
- `test/unit/core/workflow/**`

## Acceptance criteria

- [ ] `ac-1` (pending): Task đơn lẻ thấy lời nhắc review ở một lệnh chạy trước lệnh finish, kể cả khi finish bằng `--run-checks ... --finish`; member của epic không thấy; lời nhắc không in hai lần
- [ ] `ac-2` (pending): `delegationHint` của `--preflight` nêu prompt cho subagent phải ghi lệnh `harnix repo-map` đầu tiên, vẫn là một dòng và không trần token nào tăng
- [ ] `ac-3` (pending): `--transition ready/ready` (kể cả `--dry-run`) nêu lệnh nạp skill kỹ thuật khớp task (`migration-safety`, `security-lens`, `sequential-thinking`, `arch-review`), xét cả tiêu chí và `relevantPaths` chứ không chỉ title và goal; task không khớp thì không có dòng nào
- [ ] `ac-4` (pending): Vào `in_progress/implementing` khi `relevantPaths` rỗng vẫn thấy lời nhắc `harnix skill harnix-implement --reference brownfield`
- [ ] `ac-5` (pending): Vào `verifying/finishing` khi cây làm việc có file đổi ngoài `.harnix` thì có một advisory nêu `harnix tool precommit`; không có file đổi hoặc không có Git thì im lặng
- [ ] `ac-6` (pending): `docs/AGENT_USAGE_AUDIT.md` ghi mốc tuần 15–22/12 để đo lại: tỷ lệ subagent dùng `repo-map` 0/162, `brownfield` nạp đúng lúc 3/9, số lần nạp từng skill ngoài workflow

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-hints` (focused): Test lời nhắc và ngân sách token — chưa chạy / not yet run

## Evidence

_None recorded yet._
