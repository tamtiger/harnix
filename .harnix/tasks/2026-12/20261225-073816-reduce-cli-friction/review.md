# Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python

- **ID:** 20261225-073816-reduce-cli-friction
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** planning/planning
- **Created:** 2026-12-25 07:38:16 +07:00
- **Updated:** 2026-12-25 09:14:55 +07:00

**Verdict:** PENDING — 0/9 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/9 met or waived |
| Required checks | 0% | 0/7 passed |
| Residual risks | 1 | r-suite-gate: medium |

## Goal

bỏ check mặc định khi đã khai báo check tương đương; facts stale theo nội dung; `epic`, `update`, `verify-plan --path`, pipe đóng sớm; nhận diện `unittest`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): `workflow --init` không thêm `check-suite` khi một check đã khai báo có lệnh tương đương, cùng `cwd`, phủ mọi tiêu chí và `inputs` thỏa suite gate; thiếu một điều kiện thì vẫn thêm
- [ ] `ac-2` (pending): `projectFactsStale` là true chỉ khi nội dung facts dựng lại khác file hiện có; commit không đổi stack hay lệnh thì là false
- [ ] `ac-3` (pending): `harnix epic` cho cùng kết quả từ gốc và từ thư mục con; `epic` và `update` ngoài project báo cần khởi tạo, không in ENOENT
- [ ] `ac-4` (pending): Dự án Python có test import `unittest` và không có dấu hiệu pytest nhận lệnh `python -m unittest`; các dự án khác giữ `pytest`
- [ ] `ac-5` (pending): `verify-plan --path` không khớp package nào thì có cảnh báo trong `warnings`
- [ ] `ac-6` (pending): Bên đọc đóng pipe sớm thì `harnix` thoát không in stack trace
- [ ] `ac-7` (pending): Phiên bản là 3.1.0, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh
- [ ] `ac-9` (pending): Luật Route cho phép làm trực tiếp, không cần task và không cần người dùng nhắc, một thay đổi nhỏ và rõ ràng: một hành vi, tối đa ba file kể cả test, không đổi dữ liệu lưu, schema, hợp đồng công khai hay bảo mật; vẫn viết test trước, chạy test và nói rõ không tạo task; mọi bản sinh ra cho các nền tảng, AGENTS.md và tài liệu cùng nghĩa, trong ngân sách token
- [ ] `ac-10` (pending): Khối luật luôn được nạp nêu rõ: đổi dữ liệu đang lưu, schema, API công khai hoặc bảo mật luôn là task Full, dừng ở ready chờ người dùng duyệt trước khi sửa mã; câu chữ này cùng nghĩa ở mọi nền tảng và trong ngân sách token

## Required checks

- [ ] `check-suite` (full): Chạy toàn bộ suite — chưa chạy / not yet run
- [ ] `chk-init` (focused): Check mặc định và facts — chưa chạy / not yet run
- [ ] `chk-cli` (focused): Lệnh epic, update và pipe đóng — chưa chạy / not yet run
- [ ] `chk-detect` (focused): Nhận diện lệnh test — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Test hợp đồng nhanh — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu — chưa chạy / not yet run

## Decisions

- **trace-door** — Hoàn tác bằng một lần revert, không có dữ liệu phải chuyển đổi.
  - _Why:_ Không đổi schema TaskRecord, config hay manifest.
- **facts-by-content** — Facts được so theo nội dung dựng lại, không theo commit.
  - _Why:_ Cờ luôn bật thì không còn là tín hiệu; ba agent ghi nhận nó trong lần chạy thật đều bỏ qua.
- **small-change-bypass** — Thay đổi nhỏ và rõ ràng không cần task, kể cả khi người dùng không nói.
  - _Why:_ Người dùng quyết định ngày 2026-12-25: tạo task cho việc nhỏ tốn token và thời gian. Ngưỡng ba file là đề xuất, chờ người dùng duyệt plan.

## Residual risks

- **r-suite-gate** (medium) — Bỏ check mặc định làm yếu suite gate. Dấu hiệu: một task tới được finish mà không có check nào chạy cả suite. Giảm thiểu: chỉ bỏ khi check đã khai báo thỏa chính hàm của gate. Dừng: nếu phải nới gate để test xanh thì quay lại planning.

## Evidence

_None recorded yet._
