# Làm xanh và ổn định suite trên Windows

## Context & Problem Statement

Ngày 2026-12-22, trên cây chỉ có thêm một file prompt chưa theo dõi, `pnpm test:failures` báo 2 test đỏ:

- `markdown links validation`: test quét cả `.harnix/tmp/`, nơi có file nháp `readme-theirs.md` với 23 liên kết hỏng.
- `harnix status --workspace reports ahead and behind of a clone`: `git clone` thất bại khi chạy cùng suite; chạy riêng thì xanh nhưng mất 23,8 giây.

Audit session trước đó thấy suite chạy lại 5 đến 7 lần mỗi session vì `git-timeout` và `spawn UNKNOWN`, và breaker dừng task.

## Scope & Boundaries

Trong phạm vi: test và cấu hình test. Ngoài phạm vi: nới circuit breaker, đổi timeout của mã sản phẩm, xóa file trong `.harnix/tmp/` của người dùng.

## Anchored Acceptance Criteria

- ac-1: test liên kết bỏ qua `.harnix/tmp/` và `.harnix/cache/`, vẫn bắt liên kết hỏng trong tài liệu được theo dõi.
- ac-2: file test chập chờn xanh 5 trên 5 lần, không bỏ test, không thêm retry.

## Assumptions

- validated: hai test trên đỏ trong một lần chạy cả suite ngày 2026-12-22.
- validated: `readme-theirs.md` là file duy nhất có liên kết hỏng.
- assumed: còn test chập chờn khác chỉ lộ khi chạy nhiều lần; ảnh hưởng: phạm vi ac-2 rộng thêm.
- unknown: nguyên nhân `git clone` thất bại dưới tải; ảnh hưởng cao: nếu do máy hoặc mã sản phẩm thì phải replan.

## Architectural & Safety Constraints

Tuân theo `AGENTS.md` và `.harnix/spec/guides/`. Không hạ mức coverage, không nới breaker.
