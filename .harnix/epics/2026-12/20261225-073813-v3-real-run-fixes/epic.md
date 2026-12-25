# Epic: Phục hồi được, kết quả tin được và bớt ma sát CLI sau khi chạy thật v3

Phục hồi được, kết quả tin được và bớt ma sát CLI sau khi chạy thật v3

- **Cập nhật:** 2026-12-25 09:42:11 +07:00

## Next task

- `20261225-094155-spec-and-skills-reach-agents` — Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task (`planning`)

## Members (4 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261225-073814-recover-broken-state` | Phục hồi trạng thái khi con trỏ hoặc config hỏng | `full` | `completed` |
| 2 | `20261225-073815-trustworthy-checks-and-tools` | Precommit, check và tool không báo xanh giả, không treo | `full` | `completed` |
| 3 | `20261225-094155-spec-and-skills-reach-agents` | Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task | `full` | `planning` |
| 4 | `20261225-073816-reduce-cli-friction` | Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python | `full` | `planning` |

## Task Overview & Scope

### 1. `20261225-073814-recover-broken-state` — Phục hồi trạng thái khi con trỏ hoặc config hỏng

- **Trạng thái:** `completed`
- **Mục tiêu:** `doctor --fix` xóa con trỏ hỏng; thông báo lỗi nêu đúng lệnh sửa; `workflow` từ chối config không hợp lệ
- **Tiêu chí nghiệm thu:** 7 tiêu chí

### 2. `20261225-073815-trustworthy-checks-and-tools` — Precommit, check và tool không báo xanh giả, không treo

- **Trạng thái:** `completed`
- **Mục tiêu:** `precommit` đọc đúng file đã stage và nói rõ file nào chưa đọc; tiến trình con của check và tool nhận stdin đã đóng; tool từ chối đối số thừa
- **Tiêu chí nghiệm thu:** 6 tiêu chí

### 3. `20261225-094155-spec-and-skills-reach-agents` — Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task

- **Trạng thái:** `planning`
- **Mục tiêu:** Guide, skill dự án và luật đã duyệt tới được agent ở cả việc nhỏ không có task; gợi ý skill hiểu tiếng Việt; bỏ một ngõ cụt ở planning
- **Tiêu chí nghiệm thu:** 8 tiêu chí

### 4. `20261225-073816-reduce-cli-friction` — Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python

- **Trạng thái:** `planning`
- **Mục tiêu:** bỏ check mặc định khi đã khai báo check tương đương; facts stale theo nội dung; `epic`, `update`, `verify-plan --path`, pipe đóng sớm; nhận diện `unittest`
- **Tiêu chí nghiệm thu:** 9 tiêu chí

## Supporting Artifacts

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
