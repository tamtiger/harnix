# Bằng chứng tin được, suite ổn định và lệnh nhanh

## Bối cảnh

Gom các phát hiện F2, F3, F4, F5, F8, F9, F10, F14, F15, F16 và F18 trong `research.md` của epic. Phát hiện thêm lúc lập kế hoạch: `go test ./...` in một dòng `ok` và một dòng `[no test files]` đang bị từ chối nhầm, vì `TESTS_PASSED` không nhận dạng dòng `ok` của Go (kiểm bằng regex, chưa chạy Go thật).

## Phạm vi

- **Làm:** `ac-1` đến `ac-12` trong `review.md`.
- **Không làm:** nâng `testTimeout` toàn cục, bỏ test, nâng trần token, thêm cache trên đĩa, đọc báo cáo XML hay TRX, gỡ lệnh hay tool public.

## Giả định

| Giả định | Trạng thái | Nếu sai |
| --- | --- | --- |
| Nguyên nhân timeout sửa được trong repo | unknown; slice 1 đo trước khi sửa | Dừng slice 1, hỏi người dùng về số worker |
| Bản thử bỏ vòng lặp giữ nguyên đầu ra | validated trong bản sao; chưa thử epic đang mở có `order` | Test của `ac-7` bắt được |
| Mẫu output của cargo, gradle, phpunit, rspec đúng thực tế | assumed | Mẫu thừa hoặc sót, không ảnh hưởng dotnet |

## Ràng buộc

Theo `AGENTS.md` và `.harnix/spec/guides/`. Golden không được sinh lại để qua test.
