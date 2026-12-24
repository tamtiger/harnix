# Kiểm thật hook Antigravity và gói trên Node 18

## Bối cảnh

- Harnix cài hook `PreInvocation` qua plugin và trả `ephemeralMessage`. Tài liệu Antigravity hiện hành không liệt kê sự kiện này cho plugin và ghi `ephemeralMessage` đã deprecated (H1).
- `engines` nêu Node 18 trở lên, nhưng chưa ai chạy gói trên Node 18. Bản này hết hỗ trợ từ 2025-04-30.

## Phạm vi

- **Làm:** `ac-1` đến `ac-5` trong `review.md`.
- **Không làm:** đổi sàn Node, nâng vitest, thay tsup. Ba việc này chờ người dùng quyết sau khi có kết quả.

## Giả định

| Giả định | Trạng thái | Nếu sai |
| --- | --- | --- |
| `agy` 1.6.3 chạy được với profile tạm | unknown; có thể đòi đăng nhập | Dừng và nhờ người dùng đăng nhập |
| Tải được Node 18 chính thức và kiểm được mã băm | assumed | Người dùng cung cấp đường dẫn Node 18 |

## Ràng buộc

Theo `AGENTS.md` và `.harnix/spec/guides/`. Không đọc hay chép credential từ profile thật. Script chỉ chạy tay, không đóng gói.
