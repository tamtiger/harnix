# `harnix tool review-page`: duyệt plan và diff trên trình duyệt

## Vấn đề

Duyệt một plan Full phải mở 2 đến 4 file `.md`, diff nằm ở nơi khác, góp ý phải tự gõ lại vị trí. Plannotator và yêu cầu OpenSpec #1176 cho thấy nhiều người cần một trang duy nhất.

## Kết quả mong muốn

Một file HTML tự chứa. Người dùng mở, đọc theo thứ tự quan trọng, bấm vào chỗ cần góp ý, rồi sao chép toàn bộ góp ý để dán vào chat.

## Hợp đồng

`harnix tool review-page [--task <id>] [--base <ref>] [--no-diff] [--out <file>]`

- Mặc định lấy task đang mở, không có thì chỉ có diff; `--base` mặc định `HEAD`, gồm cả file mới chưa được Git theo dõi.
- Chỉ ghi dưới `.harnix/tmp/`, mặc định `.harnix/tmp/review/<task-id hoặc diff>.html`; `--out` trỏ ra chỗ khác bị từ chối.
- Kết quả JSON: `path` tương đối, số phần, số file, `cut` (file bị cắt và lý do), số chỗ đã che. Tool không mở trình duyệt.
- Thứ tự phần cố định, không nhờ model: plan và PRD; cấu hình, schema, migration; mã nguồn; test; tài liệu; file sinh ra và lockfile (thu gọn).
- Trong `.harnix/`, mọi file đổi được xếp vào nhóm file sinh ra; `prd.md`, `plan.md`, `design.md` của task được dựng ở phần đầu.
- Ngoài kho Git thì trang chỉ có phần plan; không có cả task lẫn Git thì lệnh bị từ chối.
- Giới hạn: 200 file, 64 KiB diff mỗi file, 5 MiB cả trang. Vượt thì trang ghi rõ file nào bị cắt.
- Góp ý gắn với tiêu đề hoặc `đường/dẫn:dòng`, lưu tạm trong trình duyệt. Nút sao chép tạo Markdown; tool không tự thêm lời duyệt hay từ chối.

## An toàn

- Mọi nội dung được escape; Markdown dựng bằng bộ dựng nhỏ của Harnix, không cho HTML thô, liên kết chỉ `http`, `https` và neo trong trang.
- CSP `default-src 'none'`, không gọi mạng. Script và kiểu là hằng số đóng gói, được CSP cho phép bằng hash; nội dung chỉ nằm trong HTML đã escape, không có khối dữ liệu nào cho script đọc.
- Secret và đường dẫn máy bị che bằng `redactText`.
- Git chạy với `--no-ext-diff --no-textconv` và cấu hình an toàn sẵn có, để repo lạ không chạy được chương trình qua lệnh diff.

## Đổi ranh giới cần duyệt

`AGENTS.md` hiện ghi chỉ `knowledge` và `prove-test` được ghi file. Tính năng này thêm `review-page`, và chỉ vào `.harnix/tmp/` đã được Git bỏ qua.

## Ngoài phạm vi

Server, tự gửi góp ý về agent, chia sẻ qua mạng, nhúng ảnh, thay cho `review.md`.

## Giả định

- `validated` (chạy thật 2026-12-27): sao chép từ trang mở bằng `file://` chạy trên Chrome và Edge, giữ đúng dấu tiếng Việt; `localStorage` ghi được.
- `assumed`: Firefox và Safari dùng được đường dự phòng. Nếu sai, góp ý vẫn hiện trong ô để chép tay.
- `unknown`: người dùng có thích hơn đọc `.md` không. Đây là lý do phần chọn giao diện xếp sau.
