# `harnix tool compare-page`: chọn phương án giao diện bằng mắt

## Vấn đề

Người dùng có 84 tin nhắn về giao diện ở 11 repo. Phương án giao diện hiện chỉ được mô tả bằng chữ, nên sai ý chỉ lộ ra sau khi đã viết mã.

## Kết quả mong muốn

Agent dựng 2 đến 4 phương án, tool ghép chúng thành một trang để so cạnh nhau, chọn một, ghi chú, rồi sao chép lựa chọn về chat.

## Hợp đồng

`harnix tool compare-page --option "<tên>=<file>"... [--title "<tiêu đề>"] [--out <file>]`

- 2 đến 4 phương án; mỗi file là `.html` (tối đa 1 MiB) hoặc ảnh `.png`, `.jpg`, `.webp` (tối đa 3 MiB, kiểm bằng chữ ký file), nằm dưới thư mục đang làm việc.
- Ghi dưới `.harnix/tmp/`, mặc định `.harnix/tmp/review/compare.html`.
- Trang có nút đổi khung máy tính (1440) và điện thoại (390), nút chọn, ô ghi chú, nút sao chép. Câu sao chép nêu phương án đã chọn và ghi chú; chưa chọn thì nút bị khóa.
- Bản mẫu phải tự chứa: kiểu nằm trong file, ảnh dạng `data:`. Script không chạy, tài nguyên mạng không tải. Kết quả JSON liệt kê trong `blocked` những thứ sẽ không hiển thị để agent sửa.

## An toàn

Bản mẫu nằm trong `iframe sandbox` không cấp quyền nào, dưới CSP của trang ngoài. Phép thử 2026-12-27 trên Chrome: khung có `sandbox` không đổi được tiêu đề trang ngoài; khung đối chứng không có `sandbox` thì đổi được.

## Khi nào dùng

Chỉ khi người dùng muốn xem phương án hoặc đồng ý xem. Người dùng Superpowers đã xin cách tắt tính năng tương tự (#892) và phàn nàn việc hỏi ép (#2530).

## Ngoài phạm vi

Sinh bản mẫu tự động trong CLI, chạy script của bản mẫu, server, so ảnh từng điểm ảnh.

## Giả định

- `validated`: ranh giới `sandbox` ở trên; sao chép từ `file://`.
- `assumed`: chi phí dựng thêm phương án thấp hơn làm lại giao diện. Không có số liệu; tính năng chỉ chạy khi được yêu cầu nên thiệt hại có trần.
