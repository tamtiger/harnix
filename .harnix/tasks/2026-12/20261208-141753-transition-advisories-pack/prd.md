# PRD: Advisory chuyển trạng thái: cỡ diff, lý do bỏ qua và từ mơ hồ

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Các advisory chuyển trạng thái hiện có (sửa sớm, bản nháp cũ, hint skill) chỉ thông tin và im lặng khi Git lỗi, nên một lỗi Git hay quá hạn làm advisory biến mất mà người dùng không biết. Chưa có cảnh báo khi một thay đổi quá lớn để review tốt, và chưa có cảnh báo cho tiêu chí viết bằng từ mơ hồ không kiểm chứng được. Ý tưởng lấy từ AgentKit (simplify-gate, quy tắc done-means) và thu hẹp về đúng hợp đồng advisory của Harnix: chỉ thông tin, không chặn, không thêm trường vào TaskRecord.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Advisory cỡ diff ở `verifying/finishing`: 400 dòng đổi, 8 file, 200 dòng một file (hằng số cố định).
  - Lý do bỏ qua thuộc từ vựng đóng `git-timeout` hoặc `git-failed` cho advisory dùng Git (sửa sớm, bản nháp cũ, cỡ diff); im lặng khi không có Git.
  - Advisory từ mơ hồ ở `ready/ready`, trỏ tới quy tắc ngưỡng của `harnix skill harnix-plan --reference ready-review` (mục Criteria).
  - Đồng bộ AGENTS.md, PRD và workflow.
- **Out-of-Scope (Non-Goals)**:
  - Cho cấu hình ngưỡng trong `.harnix/config.yaml` (đổi hợp đồng đóng băng).
  - Chặn chuyển trạng thái, đổi `valid`, exit code hay TaskRecord.
  - Sửa `--init-epic`, `--set-mode` (đã làm ở task trước của epic).
  - Thêm dòng vào template `workflow.md` (sát trần token).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: cỡ diff vượt ngưỡng nhận advisory nêu số đo và ngưỡng ở `verifying/finishing`; im lặng khi không có Git.
- **ac-2**: Git có mặt nhưng lỗi hoặc quá hạn thì advisory nêu `git-timeout` hoặc `git-failed`; không có Git thì im lặng.
- **ac-3**: tiêu chí từ mơ hồ không kèm lệnh, con số hay đường dẫn nhận một advisory ở `ready/ready` trỏ tới quy tắc ngưỡng.
- **ac-7**: mỗi advisory ở module riêng trong trần 300 dòng; tài liệu đồng bộ; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Advisory chỉ nằm trong `advisories` của `--dry-run` và `notice:` trên stderr; không đổi `valid`, exit code hay TaskRecord.
- Git chỉ đọc qua bộ chạy được tiêm (`runGit`, không shell, 2 giây mỗi lệnh); `changedPaths` giữ nguyên hợp đồng cho secret-scan và finish-advice.
- Không in đường dẫn tuyệt đối hay nội dung file; tuân thủ AGENTS.md và `.harnix/spec/guides/`.
- Giả định: runner git giả trong test hiện có trả một chuỗi cho mọi lệnh lạ (`assumed`, ảnh hưởng: advisory sai trong test cũ nếu parser không bỏ qua dòng sai khuôn; đã thành rủi ro `r-existing-tests`).
