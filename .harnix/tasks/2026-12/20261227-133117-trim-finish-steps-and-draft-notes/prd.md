# Bớt bước kết thúc task và ghi chú nháp trong context

## Vấn đề

- Agent chạy riêng bước `verifying/verifying` 1,13 lần mỗi task, dù lệnh gộp `--run-checks ... --finish` tự làm bước đó. Hai skill vẫn dạy cách làm tách rời.
- Quy định đòi review cho mọi task đơn lẻ, nhưng chỉ 7/129 task Lite làm theo. Quy định không ai theo chỉ tốn chữ.
- Mỗi lần `--preflight` in tới 5 ghi chú nháp. Trong 552 ghi chú chỉ 1 có hơn một task nguồn; phần lớn là quyết định riêng của một task.

Số liệu, nguồn và bằng chứng ngược: `ecosystem.md` trong thư mục `research` của task trước (`20261227-133028-restore-context-after-compaction`).

## Kết quả mong muốn

Ít lời gọi và ít chữ hơn cho mỗi task, còn mọi cổng kiểm tra giữ nguyên.

## Phạm vi

Chỉ sửa lời hướng dẫn, một lời nhắc và bộ lọc ghi chú. Không thêm cờ, không đổi bảng chuyển trạng thái, không đổi cách ghi hay duyệt learning, không xóa ghi chú cũ, không xóa reference.

## Giả định

- `validated`: lệnh gộp chạy được từ `in_progress` và giữ mọi cổng (`src/core/workflow/checks-batch.ts`).
- `assumed`: agent làm theo câu hướng dẫn mới. Nếu sai thì số lời gọi không giảm; ac-5 kiểm điều này.
- `assumed`: ghi chú nháp ít có ích. Căn cứ là 36 ghi chú tôi tự đọc và chấm, khoảng 5 dùng lại được.
