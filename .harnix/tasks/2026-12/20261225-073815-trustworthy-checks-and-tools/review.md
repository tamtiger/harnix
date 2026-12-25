# Precommit, check và tool không báo xanh giả, không treo

- **ID:** 20261225-073815-trustworthy-checks-and-tools
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** planning/planning
- **Created:** 2026-12-25 07:38:15 +07:00
- **Updated:** 2026-12-25 07:40:05 +07:00

**Verdict:** PENDING — 0/6 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/6 met or waived |
| Required checks | 0% | 0/6 passed |
| Residual risks | 1 | r-stdin-consumer: medium |

## Goal

`precommit` đọc đúng file đã stage và nói rõ file nào chưa đọc; tiến trình con của check và tool nhận stdin đã đóng; tool từ chối đối số thừa

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): `harnix tool precommit` không đối số tìm thấy secret đã stage khi chạy từ gốc, từ thư mục con, và với tên file có dấu, dấu cách hoặc dấu nháy
- [ ] `ac-2` (pending): Đường dẫn tường minh không tồn tại hoặc là thư mục làm `precommit` thoát 2 và nêu tên đường dẫn
- [ ] `ac-3` (pending): File nhị phân, quá lớn hoặc vượt trần 500 file được liệt kê trong `skipped` kèm lý do và không tính vào `files`; bỏ qua vì quá lớn hoặc vượt trần làm `ok` là false
- [ ] `ac-4` (pending): Check và tool chạy chương trình đọc stdin tới hết thì chương trình nhận EOF ngay và kết thúc trong 5 giây
- [ ] `ac-5` (pending): Tool nhận đối số thừa thì thoát 2 và nêu đối số đó
- [ ] `ac-6` (pending): Phiên bản là 3.1.0-dev.2, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-precommit` (focused): Precommit và đối số của tool — chưa chạy / not yet run
- [ ] `chk-stdin` (focused): Tiến trình con nhận EOF — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Test hợp đồng nhanh — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu — chưa chạy / not yet run

## Decisions

- **skipped-fails-closed** — File quá lớn hoặc vượt trần làm precommit không đạt; file nhị phân chỉ được liệt kê.
  - _Why:_ Ảnh và font được stage thường xuyên nên chặn sẽ gây nhiễu, còn một file văn bản lớn chưa đọc thì chưa thể gọi là sạch.
- **trace-door** — Hoàn tác bằng một lần revert, không có dữ liệu phải chuyển đổi.
  - _Why:_ Không đổi schema TaskRecord, config hay manifest.

## Residual risks

- **r-stdin-consumer** (medium) — Một công cụ hiện dựa vào stdin mở sẽ đổi hành vi. Dấu hiệu: test with-server hoặc browser đỏ. Giảm thiểu: chạy đủ test của tool. Dừng: nếu có tool cần stdin thì cho tool đó khai báo riêng, không bỏ mặc định đóng.

## Evidence

_None recorded yet._
