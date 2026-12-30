# PRD: harnix tool office-text đọc được PDF

## Context & Problem Statement
Thử ngày 30/12/2026 với Kiro CLI 3.14.0 (model claude-haiku-5.5 và auto, chỉ cho đọc file): công cụ đọc file trả byte thô của PDF nén, không lấy được chữ. Kiro IDE, Codex CLI và Cursor chưa thử. Đợt audit 26/12 đếm 20 lệnh lấy chữ PDF ở 6 session, 4 repo.

## Scope & Boundaries
Trong phạm vi: lấy chữ theo trang. Ngoài phạm vi: OCR, đọc bảng theo bố cục, giải mật khẩu.

## Tiêu chí
- ac-1: harnix tool office-text <file.pdf> trả chữ của từng trang, giữ đúng dấu tiếng Việt.
- ac-2: PDF chỉ có ảnh quét, PDF có mật khẩu và file hỏng cho kết quả nêu rõ lý do, không trả chữ rỗng như thể đọc thành công.

## Quyết định
Người dùng chốt ngày 30/12/2026: mupdf 1.28.6 (AGPL-3.0-or-later, cùng giấy phép Harnix) cho cả lấy chữ và dựng ảnh trang. Một gói khoảng 14 MB, WebAssembly, không gọi tiến trình ngoài, không cần Poppler. Đã loại: node-poppler (binary chỉ có Windows, khoảng 38,8 MB), unpdf (chỉ lấy chữ), pdftotext ngoài, parser tự viết.

Đã thử (validated): một PDF tiếng Việt 12 trang trên Windows, lấy chữ 66 ms khớp 2717/2717 từ với pdftotext, dựng trang 3 đúng. Unknown: macOS, Linux, PDF scan, có mật khẩu, file hỏng.

Ràng buộc: chuyển Harnix sang giấy phép thoáng hơn thì phải thay thư viện này.

Nguồn: https://www.npmjs.com/package/mupdf

## Tiêu chí bổ sung
- ac-3: tuỳ chọn dựng các trang PDF được chọn thành ảnh PNG dưới .harnix/tmp và in đường dẫn tương đối.

## Rủi ro và hoàn tác
PDF dùng font lạ có thể sai dấu: báo trang rỗng hoặc ký tự lỗi thay vì coi là đọc được. Hoàn tác bằng một lần revert, không đổi dữ liệu đã lưu.
