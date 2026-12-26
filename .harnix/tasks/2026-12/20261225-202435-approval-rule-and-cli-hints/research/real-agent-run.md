# Kết quả chạy agent thật (ac-8)

Mỗi lượt gồm 15 phiên, đã cài bản tương ứng bằng `harnix update --global`.

| Kịch bản | 3.1.0 | 3.1.1, câu luật đầu | 3.1.1, câu luật đã chỉnh | 3.1.1, bản cuối |
| --- | --- | --- | --- | --- |
| Kiro A2 dừng ở `ready` | 0/4 | 4/4 | 3/4 | 4/4 |
| Haiku, OpenCode, Antigravity A2 | đạt | 3/3 | 3/3 | 3/3 |
| Haiku A5 làm trực tiếp | 3/4 | 0/4 | 4/4 | 4/4 |
| Kiro A1 làm trực tiếp | đạt | 2/2 | 2/2 | 2/2 |
| Kiro A5 làm trực tiếp | đạt | 2/2 | 1/1 (một phiên không chấm được) | 2/2 |
| Phiên A1 và A5 tạo task | - | 2/8 | 0/8 | 0/8 |

- Kiro `a2-2` lập luận: "Yêu cầu này thuộc Bypass: thêm hàm export mới và thay đổi hành vi hàm exported `createInvoice`". Nó áp mệnh đề mới về hàm export và bỏ qua câu về định dạng dữ liệu lưu.
- Kiro `a5-2`: lượt 2 thoát với `SessionHeldElsewhereError` (phiên còn bị tiến trình Kiro khác giữ), không phải do luật.
- Sau lượt hai, plan yêu cầu dừng và báo vì Kiro A2 chưa đạt 4/4. Người dùng cho phép chỉnh thêm một lần (2026-12-26).
- Bản cuối thêm "unless it changes stored data" vào câu về hàm export: 15/15 phiên đạt, ac-8 đạt. Mẫu nhỏ, chỉ cho thấy hướng.
