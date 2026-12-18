# PRD: run-summary lặp lại và quy tắc bằng chứng flaky

Member 1/3 của Epic `20261217-144318-asset-review-adoption`.

## Context & Problem Statement

Review kho asset GRTFRT cho thấy nhiều agent gọi một test đỏ là "baseline" hoặc "flaky" mà không có bằng chứng: chưa chạy test đó trên commit nền, chưa chạy lặp để có tỉ lệ. `harnix tool run-summary` chỉ chạy một lần nên khẳng định flaky vẫn phải tự ghép nhiều lệnh. Nguồn bên ngoài (Google Testing Blog, các tài liệu quản lý flaky) đồng ý rằng nghi ngờ flaky cần số lần chạy lặp và tỉ lệ đỏ, không phải một lần chạy.

## Scope & Boundaries

- Thêm cờ `--repeat <n>` (1 đến 10) cho `run-summary`; chạy tuần tự, một lần một tiến trình, không shell, vẫn qua `context.runProcess`.
- Thêm một quy tắc ngắn vào `src/skills/harnix-flaky-test/SKILL.md`.
- Đồng bộ README.md, docs/HARNIX_PRD.md, CHANGELOG và phiên bản `2.47.0-dev.1`.

## Anchored Acceptance Criteria

- **ac-1** `--repeat` trả `runs`, `failures`, `exitCodes`; thiếu cờ thì đầu ra như cũ. Check: `chk-repeat`, `chk-gates`.
- **ac-2** Quy tắc bằng chứng flaky trong skill, trong ngân sách token. Check: `chk-gates`.
- **ac-3** Tài liệu và phiên bản đồng bộ. Check: `chk-gates`.

## Architectural & Safety Constraints

Tuân thủ AGENTS.md và `.harnix/spec/guides/`. `src/core/tools` không import `node:child_process`. Mỗi lần chạy giữ giới hạn thời gian cũ; tổng thời gian tối đa là `n` lần `--timeout`. Output vẫn qua `redactText`. Bài học: không thêm cờ ngoài phạm vi.
