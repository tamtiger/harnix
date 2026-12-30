# Kế hoạch

Mỗi slice: viết test đỏ trước, rồi sửa cho xanh.

- [x] [chk-ref] ac-1, ac-2: src/core/repo-map: đọc danh sách file bằng git ls-tree và nội dung bằng git show theo runner git chỉ đọc của changed.ts; không ghi cache. Giới hạn số file và thời gian.
- [x] [chk-ref] ac-3, ac-4: Kiểm ref trước khi đọc, từ chối ref bắt đầu bằng -; lỗi nêu git fetch.
- [x] [check-static] Lint và format sạch.
- [x] [check-suite] Đồng bộ tài liệu, version theo chính sách epic (3.4.0-dev.N, task cuối đóng 3.4.0), chạy toàn bộ suite.
