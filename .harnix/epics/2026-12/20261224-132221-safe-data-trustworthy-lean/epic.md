# Epic: Harnix an toàn dữ liệu, bằng chứng tin được và gọn hơn

Xử lý toàn bộ kết quả review 2026-12-24: không làm hỏng file người dùng, không ghi pass giả, suite xanh ổn định, lệnh hay dùng trả lời quanh một giây, tài liệu một nguồn và số task hợp lý

- **Cập nhật:** 2026-12-24 13:26:37 +07:00

## Next task

- `20261224-132223-trustworthy-checks-fast-commands` — Bằng chứng tin được, suite ổn định và lệnh nhanh (`planning`)

## Members (4 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261224-132222-preserve-non-utf8-user-files` | Giữ nguyên file người dùng không phải UTF-8 | `full` | `completed` |
| 2 | `20261224-132223-trustworthy-checks-fast-commands` | Bằng chứng tin được, suite ổn định và lệnh nhanh | `full` | `planning` |
| 3 | `20261224-132225-verify-antigravity-and-node18` | Kiểm thật hook Antigravity và gói trên Node 18 | `full` | `planning` |
| 4 | `20261224-132224-single-source-docs-task-grouping` | Tài liệu một nguồn và luật gom task rõ ràng | `full` | `planning` |

## Task Overview & Scope

### 1. `20261224-132222-preserve-non-utf8-user-files` — Giữ nguyên file người dùng không phải UTF-8

- **Trạng thái:** `completed`
- **Mục tiêu:** Không lệnh Harnix nào đổi một byte của file người dùng mà nó không đọc được như UTF-8; lệnh nêu rõ file và cách xử lý
- **Tiêu chí nghiệm thu:** 11 tiêu chí

### 2. `20261224-132223-trustworthy-checks-fast-commands` — Bằng chứng tin được, suite ổn định và lệnh nhanh

- **Trạng thái:** `planning`
- **Mục tiêu:** Suite xanh ổn định, lần chạy không có test không được ghi pass, status, preflight và repo-map --query trả lời quanh một giây, và các gate hở có test chặn
- **Tiêu chí nghiệm thu:** 12 tiêu chí

### 3. `20261224-132225-verify-antigravity-and-node18` — Kiểm thật hook Antigravity và gói trên Node 18

- **Trạng thái:** `planning`
- **Mục tiêu:** Biết chắc hook Antigravity và gói trên Node 18 có chạy thật không, để người dùng quyết sàn Node và công cụ bằng số liệu
- **Tiêu chí nghiệm thu:** 5 tiêu chí

### 4. `20261224-132224-single-source-docs-task-grouping` — Tài liệu một nguồn và luật gom task rõ ràng

- **Trạng thái:** `planning`
- **Mục tiêu:** Mỗi hợp đồng còn một bản đúng với mã, AGENTS.md chỉ giữ luật hiện hành, và agent gom việc thành ít task Full thay vì nhiều epic và task Lite
- **Tiêu chí nghiệm thu:** 8 tiêu chí

## Supporting Artifacts

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
