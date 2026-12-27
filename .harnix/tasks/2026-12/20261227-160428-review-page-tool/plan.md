# Kế hoạch

## Các bước

- [x] [chk-review-page] Viết test đỏ rồi tạo `src/core/tools/page/markdown.ts` cho ac-3: tiêu đề, danh sách, checkbox, bảng, khối mã, liên kết `javascript:`, HTML thô, `</script>` trong nội dung.
- [x] [chk-review-page] Viết test đỏ rồi tạo `src/core/tools/page/diff.ts` cho ac-1, ac-2: tách hunk thành dòng có số, file đổi tên, file nhị phân, file mới chưa theo dõi, tên có dấu và dấu cách, xếp phần theo bảng dữ liệu, ba giới hạn.
- [x] [chk-review-page] Tạo `src/core/tools/page/shell.ts` (khung trang, CSP, kiểu sáng và tối) và `page/client.ts` (script hằng số: góp ý, lưu tạm, sao chép, đường dự phòng) cho ac-4.
- [x] [chk-review-page] Tạo `src/core/tools/review-page.ts` cho ac-2, ac-5: chạy một lệnh `git diff` qua `context.runProcess` với `whole` (giữ tới 16 MiB) rồi tách theo file, che secret; `page/output.ts` kiểm nơi ghi kể cả qua symlink hay junction; đăng ký trong `registry.ts`, `situations.ts` và bí danh.
- [x] [chk-exercise-review-page] Viết `scripts/exercise-review-page.mjs` cho ac-1, ac-3, ac-4: repo tạm, chạy bản build, mở trang bằng Playwright, góp ý hai chỗ, sao chép, dán lại, so từng chữ; tải lại trang thấy góp ý còn; đếm yêu cầu mạng bằng 0; nội dung độc không đổi được tiêu đề trang, có ca đối chứng.
- [x] [chk-gates] Hướng dẫn cho ac-6: `harnix-verify/references/tools.md` và một dòng ở `harnix-plan/references/ready-review.md`: khi dừng ở `ready` thì đưa thêm đường dẫn trang nếu người dùng muốn xem trên trình duyệt; không tự tạo trang mỗi lần.
- [x] [chk-gates] Sửa câu về tool được ghi file trong `AGENTS.md`, `docs/MAINTAINER_REFERENCE.md`, `harnix-verify/references/tools.md`; cập nhật PRD, README, `scripts/audit/catalog.mjs`.
- [x] [chk-gates] Tăng phiên bản một lần `3.3.0-dev.2`.
- [x] [check-suite] [check-lint] [check-typecheck] Chạy toàn bộ kiểm tra.

## Mỗi check chứng minh gì

`chk-review-page` phủ ac-1, ac-2, ac-3, ac-5 ở mức hàm. `chk-exercise-review-page` chứng minh ac-1, ac-3 và ac-4 trong trình duyệt thật; test đơn vị không thay được phần này. `chk-gates` phủ ac-6.

## Hoàn tác

Bỏ commit là đủ. File đã tạo nằm trong `.harnix/tmp/`, xóa được bất cứ lúc nào.

## Dấu hiệu nên dừng

- Phải thêm thư viện dựng Markdown hoặc tô màu mới dùng được: dừng và hỏi.
- Nội dung độc chạy được script trong ca kiểm.
- Người dùng dùng thử thấy không hơn đọc `.md`: bỏ phần `compare-page`.
