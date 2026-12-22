# Sửa bộ đo audit cho hook PreToolUse và đọc file Antigravity

- **ID:** 20261222-132502-fix-agent-usage-audit-counting
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** planning/planning
- **Created:** 2026-12-22 13:25:02 +07:00
- **Updated:** 2026-12-22 13:50:32 +07:00

**Verdict:** PENDING — 0/4 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/4 met or waived |
| Required checks | 0% | 0/2 passed |

## Goal

Sửa bộ đo audit cho hook PreToolUse và đọc file Antigravity

## Relevant paths

- `CHANGELOG.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `package.json`
- `scripts/audit/adapters/antigravity.mjs`
- `scripts/audit/adapters/claude.mjs`
- `scripts/audit/metrics/compliance.mjs`
- `test/workflow/audit/**`

## Acceptance criteria

- [ ] `ac-1` (pending): Audit đếm đúng 1 cho một lần hook Harnix `PreToolUse` có `content` rỗng và chữ nằm ở `stdout`, kể cả khi có thêm bản ghi `hook_additional_context`; hook của công cụ khác hoặc `stdout` hỏng đếm 0 và không báo lỗi
- [ ] `ac-2` (pending): Hai lần `read_file` của Antigravity trên hai dải dòng khác nhau không bị tính là đọc lặp hay đọc cả file
- [ ] `ac-3` (pending): `docs/AGENT_USAGE_AUDIT.md` ghi rõ số đo hook và đọc file cũ không so trực tiếp được với số mới
- [ ] `ac-4` (pending): Audit chỉ đếm một lần sửa nghĩa vụ là replan khi task đã qua `planning`; sửa có `--reason` lúc còn `planning` đếm 0, và `docs/AGENT_USAGE_AUDIT.md` ghi số replan cũ không so được

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-audit` (focused): Test bộ đo audit — chưa chạy / not yet run

## Evidence

_None recorded yet._
