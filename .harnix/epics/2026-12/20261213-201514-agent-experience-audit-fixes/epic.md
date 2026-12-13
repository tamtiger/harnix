# Epic: Cải tiến trải nghiệm agent khi chạy Harnix theo audit 3 ngày

Giảm lỗi lặp lại của agent khi dùng harnix: thông điệp lỗi tự chỉ cách sửa, cổng ready chặt hơn, skill không bị cắt đuôi, agent biết dùng harnix tool, và tool browser tìm được Playwright global.

- **Cập nhật:** 2026-12-13 20:15:14 +07:00

## Next task

Không còn task nào chưa hoàn tất.

## Members (4 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261213-201515-cli-errors-and-ready-gate` | Thông điệp lỗi CLI tự chỉ cách sửa và cổng await rõ ràng | `full` | `completed` |
| 2 | `20261213-201516-skill-truncation-repo-map` | Đo đúng skill bị cắt đuôi và nhắc repo-map ở chỗ còn im lặng | `full` | `completed` |
| 3 | `20261213-201517-tool-adoption-hints` | Hook nhắc harnix tool guard đúng lúc lệnh phá hủy | `full` | `completed` |
| 4 | `20261213-201518-browser-playwright-global` | Tool browser và e2e-all tìm được Playwright cài global | `full` | `completed` |

## Task Overview & Scope

### 1. `20261213-201515-cli-errors-and-ready-gate` — Thông điệp lỗi CLI tự chỉ cách sửa và cổng await rõ ràng

- **Trạng thái:** `completed`
- **Mục tiêu:** Lỗi của harnix workflow mà agent hay gặp (--task, digest, cờ thiếu, scaffold-docs) tự nêu lệnh đúng để sửa trong một lần; đầu ra await nói rõ phải dừng chờ duyệt.
- **Tiêu chí nghiệm thu:** 6 tiêu chí

### 2. `20261213-201516-skill-truncation-repo-map` — Đo đúng skill bị cắt đuôi và nhắc repo-map ở chỗ còn im lặng

- **Trạng thái:** `completed`
- **Mục tiêu:** Audit chỉ tính một lần nạp skill là bị cắt khi kết quả thiếu dòng '-- end of skill --' (số hiện tại 84% đếm cả khi đầu ra vẫn đủ), hook nhắc repo-map phủ thêm git grep, và hai danh sách lệnh cắt của hook và audit không lệch nhau.
- **Tiêu chí nghiệm thu:** 4 tiêu chí

### 3. `20261213-201517-tool-adoption-hints` — Hook nhắc harnix tool guard đúng lúc lệnh phá hủy

- **Trạng thái:** `completed`
- **Mục tiêu:** Trong 3 session audit chưa có lần agent nào tự gọi harnix tool để làm việc thật vì không nơi nào nhắc tới (chỉ một dòng trong workflow.md đã sát trần token); hook PreToolUse nhắc harnix tool guard khi lệnh Bash hoặc PowerShell khớp một rule guard, không chạy gì và không chặn.
- **Tiêu chí nghiệm thu:** 4 tiêu chí

### 4. `20261213-201518-browser-playwright-global` — Tool browser và e2e-all tìm được Playwright cài global

- **Trạng thái:** `completed`
- **Mục tiêu:** harnix tool browser và e2e-all chạy được khi Playwright chỉ cài global (npm install -g playwright): tìm theo thứ tự cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH, thư mục npm global suy ra không cần chạy lệnh; Harnix vẫn không cài gì, không mạng; epic đóng bằng bản phát hành 2.46.0.
- **Tiêu chí nghiệm thu:** 7 tiêu chí
