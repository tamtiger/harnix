# Agent dừng chờ duyệt khi đổi dữ liệu lưu, và lỗi CLI chỉ được đường đi tiếp

## Vấn đề

Chạy lại kịch bản thật trên bản 3.1.0 ngày 2026-12-25 (33 phiên chạy trọn, bốn nền tảng):

| # | Lỗi | Bằng chứng |
|---|---|---|
| 1 | Kiro sửa thẳng dữ liệu đã lưu, không tạo task, không chờ duyệt | A2: Kiro 0/4 đạt; Claude, OpenCode, Antigravity 6/6 đạt |
| 2 | Haiku lập task Full cho thay đổi nhỏ vì coi mọi hàm `pub` là hợp đồng công khai | A5: Haiku 1/4 phiên |
| 3 | Gộp cờ `harnix status` hoặc gọi `workflow --criteria` thiếu giá trị thì lỗi không chỉ ra lệnh đúng | 3 phiên (2 OpenCode, 1 Haiku) |
| 4 | `precommit` không quét gì khi danh sách file stage vượt 64 KiB | đọc mã `src/core/tools/precommit.ts`, hàm `gitOutput`; test hiện tại đang khóa hành vi này |
| 5 | Bảng lệnh ghi điều kiện cho `--reset-breaker` nhưng không ghi cho `--replace-check` | `workflow.md`; một phiên OpenCode ở lần chạy trước tự thay check, lần này 0/12 |

Nguyên nhân của lỗi 1, thử 4 phiên Kiro cho mỗi cách viết:

| Câu luật | Xếp Full | Dừng chờ duyệt |
|---|---|---|
| Hiện tại | 0/4 | 0/4 |
| Thêm định nghĩa dữ liệu lưu | 4/4 | 0/4, lý do "phiên không có người dùng" |
| Thêm cả định nghĩa duyệt | 4/4 | 4/4 |

## Kết quả mong muốn

- **ac-1, ac-2, ac-3:** luật Route định nghĩa ba khái niệm: dữ liệu lưu, duyệt, hợp đồng công khai. Mọi nền tảng nhận cùng một câu.
- **ac-4:** không nâng trần token, không mất luật nào đang được test khóa.
- **ac-5:** lỗi gộp cờ kèm một lệnh chạy được.
- **ac-6:** `precommit` quét được phần nó đọc tới và nói rõ còn phần chưa đọc.
- **ac-7:** điều kiện của `--replace-check` nằm ngay tại dòng lệnh.

- **ac-8:** agent thật làm đúng trên bản đã cài, không chỉ đúng câu chữ trong test.

## Không làm

- Không chặn `--replace-check` bằng mã: 12/12 phiên lần này không lạm dụng, và Harnix không biết ai cho phép.
- Không đổi dạng output của `harnix status`.
- Không sửa việc một phiên Haiku dừng trước `--finish` để hỏi: chỉ 1/12 phiên và nó báo đúng trạng thái.
- Không thêm hook cho OpenCode hay Cursor.

## Giả định

| Giả định | Trạng thái | Nếu sai |
|---|---|---|
| Câu luật có tác dụng khi nằm trong đoạn Route, không chỉ khi là file steering riêng | assumed | lỗi 1 còn nguyên; slice 6 đo trực tiếp |
| Kiro khi chat trực tiếp cư xử giống chế độ `--no-interactive` | unknown, ảnh hưởng thấp | luật vẫn đúng cho cả hai chế độ |
| Buffer đầy của bộ chạy tiến trình giữ phần đuôi, tên đầu có thể bị cắt dở | validated (`tool-process.ts`, `check-runner.ts`) | bỏ nhầm một tên file |
