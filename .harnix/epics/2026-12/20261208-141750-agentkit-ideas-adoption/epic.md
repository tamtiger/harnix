# Epic: Áp dụng ý tưởng chọn lọc từ AgentKit vào Harnix

Đưa vào Harnix các cơ chế đã chọn lọc từ kho AgentKit: chất lượng review và debug, hook Claude không phụ thuộc Git Bash, advisory mới, nâng cấp vòng learning và doctor, mà vẫn giữ ranh giới sản phẩm (không daemon, không mạng, hook không chặn, trần token chỉ giảm).

- **Cập nhật:** 2026-12-08 14:32:40 +07:00

## Next task

- `20261208-141753-transition-advisories-pack` — Advisory chuyển trạng thái và khởi tạo epic với member Full (`planning`)

## Members (5 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261208-143057-epic-tooling-full-members` | Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp | `full` | `completed` |
| 2 | `20261208-141753-transition-advisories-pack` | Advisory chuyển trạng thái và khởi tạo epic với member Full | `full` | `planning` |
| 3 | `20261208-141751-reasoning-quality-skill-pack` | Gói chất lượng review, debug và lập kế hoạch trong skill | `full` | `planning` |
| 4 | `20261208-141754-learning-quality-signals` | Learning: tín hiệu chất lượng và gợi ý từ lịch sử git | `full` | `planning` |
| 5 | `20261208-141752-claude-hook-without-bash` | Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance | `full` | `planning` |

## Task Overview & Scope

### 1. `20261208-143057-epic-tooling-full-members` — Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp

- **Trạng thái:** `completed`
- **Mục tiêu:** Sửa các lỗi công cụ khiến epic toàn member Lite: thêm --init-epic --mode, --set-mode và cảnh báo gộp đúng lúc, đúng đối tượng
- **Tiêu chí nghiệm thu:** 4 tiêu chí

### 2. `20261208-141753-transition-advisories-pack` — Advisory chuyển trạng thái và khởi tạo epic với member Full

- **Trạng thái:** `planning`
- **Mục tiêu:** Thêm advisory cỡ diff, lý do bỏ qua và từ mơ hồ; sửa công cụ epic để tạo member Full (--mode, --set-mode, cảnh báo gộp lúc tạo)
- **Tiêu chí nghiệm thu:** 4 tiêu chí

### 3. `20261208-141751-reasoning-quality-skill-pack` — Gói chất lượng review, debug và lập kế hoạch trong skill

- **Trạng thái:** `planning`
- **Mục tiêu:** Gói chất lượng review, debug và lập kế hoạch trong skill
- **Tiêu chí nghiệm thu:** 8 tiêu chí

### 4. `20261208-141754-learning-quality-signals` — Learning: tín hiệu chất lượng và gợi ý từ lịch sử git

- **Trạng thái:** `planning`
- **Mục tiêu:** Nâng chất lượng learning: trùng lặp, mâu thuẫn, nội dung suy ra được; gợi ý luật và skill từ lịch sử git
- **Tiêu chí nghiệm thu:** 9 tiêu chí

### 5. `20261208-141752-claude-hook-without-bash` — Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance

- **Trạng thái:** `planning`
- **Mục tiêu:** Hook Claude chạy bằng PowerShell trên Windows; doctor --score xác định và manifest có provenance build
- **Tiêu chí nghiệm thu:** 7 tiêu chí

## Supporting Artifacts

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
