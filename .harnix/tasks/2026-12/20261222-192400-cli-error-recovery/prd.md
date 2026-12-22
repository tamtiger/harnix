# Lỗi đường dẫn task và harnix tool --help chỉ ra cách sửa

## Bối cảnh

`Task path is unsafe.` không nêu đường dẫn nào; tái hiện với `/` cuối, `./` và `\` (đường dẫn có `[]` vẫn được nhận). `harnix tool --help` trả `Unknown tool --help.` (mã 2). Tần suất thấp, chi phí sửa thấp.

## Phạm vi

Thông điệp và hint; `--help` ở mức danh mục. Không tự chuẩn hóa đường dẫn, không đổi validator nhận gì.
