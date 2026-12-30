# Kế hoạch

- [x] Thêm dependency mupdf 1.28.6, chỉ import động trong nhánh pdf để lệnh khác và hook không nạp WASM; kiểm luật kiến trúc của src/core/tools và pnpm smoke:tarball.
- [x] [chk-pdf] ac-1: test đỏ với PDF sinh trong test (không commit file nhị phân), rồi thêm nhánh pdf ở src/core/tools/office-text.ts.
- [x] [chk-pdf] ac-2: test đỏ cho PDF ảnh quét, có mật khẩu, file hỏng; giữ giới hạn kích thước như docx.
- [x] [chk-pdf] ac-3: test đỏ rồi thêm tuỳ chọn dựng ảnh, chỉ ghi dưới .harnix/tmp, giới hạn số trang.
- [x] Đồng bộ help, tài liệu, khối Tools trong activation nếu còn trong trần token; version theo chính sách epic.
- [x] [check-suite] Toàn bộ suite xanh.
