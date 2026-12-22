# repo-map outline không còn kết quả rỗng hay skipped mà không nói lý do

## Bối cảnh

Trong cửa sổ audit: 121 lệnh repo-map, 12 kết quả rỗng, `not-found` hoặc `skipped`, trong đó khoảng 6 là `ready` mà không có symbol nào. Chạy lại được hai trường hợp: symbol không khai báo trong file được chỉ định. Nguyên nhân các trường hợp còn lại chưa xác minh. Đích là thư mục trả `skipped` không kèm lý do.

## Phạm vi

Hint cho symbol không khai báo và đích là thư mục. `repo-map-internal.ts` đang 299 trên trần 300 dòng code: chỉ tách nếu việc nối hint cần thêm dòng ở đó.

Ngoài phạm vi: `--body` khi thiếu cache, rào chắn đọc thân, `--refs`, grammar mới.
