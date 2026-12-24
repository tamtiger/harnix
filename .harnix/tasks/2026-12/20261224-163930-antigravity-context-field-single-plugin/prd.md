# Antigravity: đổi trường context và bỏ plugin thừa khi có bằng chứng

## Vấn đề và kết quả mong muốn
- Hook `PreInvocation` trả `ephemeralMessage`; `ANTIGRAVITY_FACTS` ghi trường này đã deprecated, thay bằng `systemMessage`.
- `setup --antigravity` cài hai plugin giống nhau (`~/.gemini/config/plugins/harnix` và `~/.gemini/antigravity-cli/plugins/harnix`), trong khi phiên `agy` 1.6.4 thật chỉ nạp plugin ở `config/plugins`.
- Kết quả: dùng đúng trường model nhận được, và chỉ còn các plugin thật sự được nạp.

## Phạm vi và ngoài phạm vi
- Trong: định dạng output hook Antigravity, root plugin của registry, gỡ an toàn plugin cũ, test, tài liệu hợp đồng.
- Ngoài: platform khác; transcript `antigravity-cli/brain` mà `session-report` đọc (không đụng).

## Giả định và ràng buộc
- `assumed`: `systemMessage` hợp lệ cho `PreInvocation` (lấy từ fact đã lưu, chưa thử). Sai thì giữ `ephemeralMessage`.
- `unknown` (ảnh hưởng cao): Antigravity Desktop và IDE nạp thư mục nào. Cần người dùng kiểm trên máy có Desktop; chưa có thì không bỏ plugin CLI.
- `assumed`: `agy` trong máy còn đăng nhập; script thử tốn một ít quota.
- Đổi output hook và root là đổi hợp đồng ở PRD 226, IMPLEMENTATION_PLAN 4 (dòng 654): cập nhật cùng thay đổi.

## Tiêu chí chấp nhận
- ac-1, ac-2, ac-3 như trong task.
