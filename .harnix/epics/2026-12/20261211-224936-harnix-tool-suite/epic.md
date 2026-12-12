# Epic: Lệnh harnix tool: kho công cụ dựng sẵn cho agent

Thêm lệnh công khai harnix tool đóng gói 13 công cụ dựng sẵn trong package, không thêm thư mục global, với ranh giới tiến trình hẹp và có kiểm chứng.

- **Cập nhật:** 2026-12-11 22:49:36 +07:00

## Next task

Không còn task nào chưa hoàn tất.

## Members (4 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261211-224937-tool-framework` | Khung lệnh tool, registry và ranh giới tiến trình | `full` | `completed` |
| 2 | `20261211-224938-tool-readonly-checks` | Nhóm tool phân tích chỉ đọc | `full` | `completed` |
| 3 | `20261211-224939-tool-process-tools` | Nhóm tool chạy tiến trình | `full` | `completed` |
| 4 | `20261211-224940-tool-data-reports` | Nhóm tool đọc dữ liệu và báo cáo | `full` | `completed` |

## Task Overview & Scope

### 1. `20261211-224937-tool-framework` — Khung lệnh tool, registry và ranh giới tiến trình

- **Trạng thái:** `completed`
- **Mục tiêu:** Dựng lệnh harnix tool, registry dữ liệu, mô-đun tiến trình duy nhất, bộ chạy script đóng gói và đồng bộ ranh giới nới có hạn chế trong AGENTS.md, PRD và workflow.
- **Tiêu chí nghiệm thu:** 4 tiêu chí

### 2. `20261211-224938-tool-readonly-checks` — Nhóm tool phân tích chỉ đọc

- **Trạng thái:** `completed`
- **Mục tiêu:** Thêm năm tool phân tích chỉ đọc thuần TypeScript: precommit, guard (shell và sql), env-check, text-check, redact, không bao giờ in giá trị secret.
- **Tiêu chí nghiệm thu:** 6 tiêu chí

### 3. `20261211-224939-tool-process-tools` — Nhóm tool chạy tiến trình

- **Trạng thái:** `completed`
- **Mục tiêu:** Thêm năm tool bật tiến trình trong ranh giới đã nới: run-summary, with-server, port-who và hai script browser, e2e-all chuyển từ kho tool của người dùng.
- **Tiêu chí nghiệm thu:** 6 tiêu chí

### 4. `20261211-224940-tool-data-reports` — Nhóm tool đọc dữ liệu và báo cáo

- **Trạng thái:** `completed`
- **Mục tiêu:** Thêm ba tool đọc dữ liệu: peek, office-text (docx, xlsx bằng node:zlib) và session-report có ma trận hỗ trợ trung thực theo từng nền tảng Harnix.
- **Tiêu chí nghiệm thu:** 4 tiêu chí

## Supporting Artifacts

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
- [`spec.md`](./spec.md) — Đặc tả thiết kế miền & hợp đồng kiến trúc.
