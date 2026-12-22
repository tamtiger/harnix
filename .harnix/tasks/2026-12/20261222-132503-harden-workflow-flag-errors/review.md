# Chặn đầu vào sai và làm rõ hint của workflow và repo-map

- **ID:** 20261222-132503-harden-workflow-flag-errors
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** planning/planning
- **Created:** 2026-12-22 13:25:03 +07:00
- **Updated:** 2026-12-22 13:50:33 +07:00

**Verdict:** PENDING — 0/5 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/5 met or waived |
| Required checks | 0% | 0/2 passed |

## Goal

Chặn đường dẫn ghép bằng dấu phẩy và gợi ý khi gọi hai action

## Relevant paths

- `CHANGELOG.md`
- `package.json`
- `src/cli-hints.ts`
- `src/commands/workflow-error-hints.ts`
- `src/core/repo-map/refs.ts`
- `src/core/verification/input-digest.ts`
- `src/core/workflow/plan-edit.ts`
- `src/core/workflow/transition-advisories.ts`
- `test/integration/commands/workflow-error-hints.test.ts`
- `test/unit/core/workflow/plan-edit.test.ts`

## Acceptance criteria

- [ ] `ac-1` (pending): `--set-paths` và `--batch` từ chối đường dẫn có dấu phẩy nằm ngoài `{}` với exit 2, task không đổi và hint nêu cách lặp cờ; glob như `src/{a,b}.ts` vẫn được nhận
- [ ] `ac-2` (pending): Gọi hai action workflow cùng lúc giữ nguyên thông báo lỗi và thêm hint chạy từng action; khi có `--reset-breaker` thì hint nêu cần người dùng cho phép
- [ ] `ac-3` (pending): `harnix workflow --criterion <id> --waive` (và `--waived`) trả hint chạy được: `--batch --file` với `status: "waived"` và `waiverReason`, không còn gợi ý `--save`
- [ ] `ac-4` (pending): `repo-map --refs` nhận chuỗi không phải định danh như `a.b.c`, `Name(` hoặc `class Name` thì vẫn exit 2 nhưng hint nêu sẵn lệnh `--refs` với định danh đã tách
- [ ] `ac-5` (pending): Vào `ready` khi một input của required check không khớp file nào thì có advisory nêu input đó, `valid` và exit code không đổi

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-flags` (focused): Test đường dẫn, hint lỗi và advisory input — chưa chạy / not yet run

## Evidence

_None recorded yet._
