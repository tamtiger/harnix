# Epic: Giảm lỗi agent và nhiễu context theo audit 15-30/12

**Tiến độ:** 2/4 task xong. Tiếp theo: repo-map đọc được một git ref khác (planning).

Agent sửa được lệnh sai ngay lượt sau, số đo session phản ánh đúng, context bớt nhiễu và repo-map đọc được nhánh khác.

- **Cập nhật:** 2026-12-30 16:00:03 +07:00

## Task thành viên (4)

| # | Task | Loại | Trạng thái | Tiêu chí đạt |
|---|------|------|------------|--------------|
| 1 | Gợi ý lỗi CLI và khai cwd, command cho từng member | Full | completed | 7/7 |
| 2 | Đo session đúng và bớt nhiễu context | Full | completed | 5/5 |
| 3 | repo-map đọc được một git ref khác | Full | planning | 0/4 |
| 4 | harnix tool office-text đọc được PDF | Full | planning | 0/3 |

### 1. Gợi ý lỗi CLI và khai cwd, command cho từng member

`20261230-145122-actionable-cli-errors`

Khi gõ sai lệnh, agent thấy ngay lệnh đúng trong lỗi và sửa được ở lượt kế tiếp.

### 2. Đo session đúng và bớt nhiễu context

`20261230-145123-accurate-session-metrics`

Số đo session phản ánh đúng việc nạp skill và lỗi harnix, context tự chèn bớt nội dung không liên quan.

### 3. repo-map đọc được một git ref khác

`20261230-145124-repo-map-git-ref`

Agent tìm được symbol chỉ có trên nhánh khác, ví dụ origin/ci, mà không phải checkout.

- [ ] harnix repo-map --refs <symbol> --ref <git-ref> trả nơi khai báo và dùng symbol theo nội dung tại ref đó.
- [ ] harnix repo-map --outline <path> --ref <git-ref> đọc được file chỉ tồn tại ở ref đó.
- [ ] Dùng --ref không đổi working tree, index, nhánh hiện tại và cache repo-map của working tree.
- [ ] Ref không tồn tại cho lỗi nêu cần git fetch trước; Harnix không tự fetch.

### 4. harnix tool office-text đọc được PDF

`20261230-152026-office-text-pdf`

Agent không tự mở được PDF, ví dụ Kiro CLI, vẫn lấy được chữ bằng một lệnh harnix.

- [ ] harnix tool office-text <file.pdf> trả chữ của từng trang, giữ đúng dấu tiếng Việt.
- [ ] PDF chỉ có ảnh quét, PDF có mật khẩu và file hỏng cho kết quả nêu rõ lý do, không trả chữ rỗng như thể đọc thành công.
- [ ] harnix tool office-text có tuỳ chọn dựng các trang PDF được chọn thành ảnh PNG dưới .harnix/tmp và in đường dẫn tương đối.

## Tài liệu kèm theo

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
