# Cải tiến Harnix từ số liệu audit agent

- **ID:** 20261130-141734-audit-driven-improvements
- **Mode:** full
- **Follow-up of:** 20261130-141723-agent-usage-audit
- **Status:** planning/planning
- **Created:** 2026-11-30 14:17:34 +07:00
- **Updated:** 2026-11-30 14:17:34 +07:00

**Verdict:** PENDING — 0/4 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/4 met or waived |
| Required checks | 0% | 0/3 passed |

## Goal

Biến số liệu của lần chạy audit đầu thành các cải tiến nhỏ, có kiểm chứng: hint cho tổ hợp cờ hay sai, nhắc hướng dẫn agent lỗi thời, và điều chỉnh hướng dẫn điều hướng mã.

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): Danh sách cải tiến được chốt từ lần chạy audit đầu theo bảng quy tắc ở docs/AGENT_USAGE_AUDIT.md; mỗi mục ghi số liệu nguồn (số đếm, không đường dẫn) và loại cần duyệt.
- [ ] `ac-2` (pending): Mỗi tổ hợp cờ gây lỗi lặp từ ba lần trở lên (ví dụ --brief với --tick, --body với --format compact) có hint nêu cách dùng đúng hoặc được cho phép nếu hợp lý, kèm test hồi quy.
- [ ] `ac-3` (pending): harnix doctor có finding mới mức warning khi một agent mang hướng dẫn hoặc skill lỗi thời so với CLI hiện tại, có mã trong DOCTOR_FINDING_CODES và một fixture sinh ra nó.
- [ ] `ac-4` (pending): Tài liệu, AGENTS.md, README và CHANGELOG đồng bộ; phiên bản gói 2.41.2; trần token không được nâng.

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-improve-focused` (focused): hint và finding doctor — chưa chạy / not yet run
- [ ] `chk-improve-gates` (focused): cổng hợp đồng và tài liệu — chưa chạy / not yet run

## Evidence

_None recorded yet._
