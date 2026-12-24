# Giữ nguyên file người dùng không phải UTF-8

## Bối cảnh

`setup --claude|--codex|--opencode` và `harnix update` đọc file dùng chung bằng `utf8`, byte lạ thành U+FFFD, rồi ghi lại cả file. Lệnh vẫn exit 0. Đã tái hiện bằng CLI thật trong home giả với latin1 và UTF-16. Chi tiết: phát hiện F1 trong `research.md` của epic.

## Phạm vi

- **Làm:** từ chối và giữ nguyên file không đọc được như UTF-8 ở mọi chỗ Harnix ghi lại một file người dùng: cài đặt toàn cục, `AGENTS.md` dự án, `learned.md`, `plan.md`.
- **Không làm:** tự chuyển mã file; đổi schema hay enum của manifest; thêm trường vào kết quả uninstall; sửa hai dòng trống thừa sau uninstall.

## Tiêu chí

`ac-1` đến `ac-11` trong `review.md`. Ba điểm dễ hiểu nhầm:

- `harnix update` không có đường exit 1 cho `AGENTS.md` được giữ nguyên, nên `ac-3` giữ exit code như hiện nay và báo qua `agentsFile`.
- Kết quả uninstall không có trường `warnings`, nên `ac-7` chỉ đòi file nằm trong `preserved`.
- UTF-16 không BOM chứa toàn ký tự ASCII vẫn là UTF-8 hợp lệ về mặt byte, nên byte NUL phải bị coi là không hợp lệ.

## Giả định

| Giả định | Trạng thái | Nếu sai |
| --- | --- | --- |
| Giải mã chặt rồi mã hóa lại trả đúng byte khi giữ BOM | validated bằng đặc tả `TextDecoder` với `fatal` và `ignoreBOM`; test `ac-5` chứng minh | Snapshot phải giữ byte |
| File nguyên khối chỉ bị ghi khi hash khớp nên không mất dữ liệu | validated bằng đọc `decision.ts` và `project-files.ts` | Thêm đọc chặt ở `project-files.ts` |
| `learned.md` và `plan.md` có cùng lỗi | assumed, suy từ mã, chưa chạy; test đỏ sẽ xác nhận | Bỏ `ac-8` hoặc `ac-9` |

## Ràng buộc

Theo `AGENTS.md` và `.harnix/spec/guides/`. Thông báo không chứa đường dẫn tuyệt đối. Test không chạm home thật.
