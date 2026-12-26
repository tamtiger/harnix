# PRD: Workflow báo ngay input sai thay vì bỏ qua im lặng

## 1. Bối cảnh và vấn đề

Một số input sai của `harnix workflow` được nhận mà không báo, nên lỗi chỉ lộ ra sau: `--batch` bỏ qua `cwd` và mọi trường lạ trong một check (check chạy sai thư mục); `--input "a+b"` được lưu nguyên thành một glob không khớp gì (gặp ở 4 repo); check khớp 0 file không được nhắc lúc khai báo. Task đã hủy không cất riêng được, nên agent xóa tay thư mục task (gặp ở 4 repo).

Bằng chứng và cách đếm: `research.md` của epic.

## 2. Phạm vi

- **Làm:** các tiêu chí ở mục 3.
- **Không làm:**
  - Không tách `--input` theo dấu `+` vì `+page.svelte` là tên file hợp lệ
  - Không từ chối glob khớp 0 file: khi lập kế hoạch, file test thường chưa có
  - Không thêm lệnh xóa task: dữ liệu task thuộc người dùng
  - Không đổi cách bộ ngắt mạch đếm crash (exit 134): crash cũng có thể là lỗi thật, cần người dùng quyết định riêng

## 3. Tiêu chí nghiệm thu

- **ac-1**: `harnix workflow --batch` lưu `cwd` của check đúng như `--set-check --cwd`
- **ac-2**: `harnix workflow --batch` từ chối trường không hỗ trợ trong từng phần tử, nêu phần tử, tên trường và các trường hợp lệ; task không đổi
- **ac-3**: Khai báo check có glob khớp 0 file vẫn được lưu và in một dòng `notice:` nêu glob đó
- **ac-4**: Khi glob khớp 0 file có dấu `+` nối nhiều mẫu, `notice:` nêu cách viết lại chạy được; đường dẫn thật chứa `+` không bị nhắc
- **ac-5**: Khai báo check có toán tử shell (`&&`, `||`, `|`, `;`) in `notice:` rằng check chạy không qua shell và nêu dạng thay thế; toán tử nằm trong dấu nháy không bị nhắc
- **ac-6**: `harnix archive --task <id>` liệt kê, và với `--apply` cất, đúng một task `completed` hoặc `cancelled` không thuộc epic, không cần chờ số ngày; `--restore` đưa về được
- **ac-7**: `harnix archive --task` từ chối task chưa kết thúc và task thuộc epic, kèm lý do và lệnh dùng được

## 4. Quyết định và rủi ro

- **d-notice-not-reject**: Glob khớp 0 file chỉ được nhắc, không bị từ chối. Lý do: File test thường chưa tồn tại khi lập kế hoạch.
- **d-archive-one**: Cất task theo id thay vì xóa. Lý do: Giữ quy tắc dữ liệu task thuộc người dùng và vẫn khôi phục được.
- **r-strict-batch** (low): Script cũ truyền trường thừa vào batch sẽ bị từ chối. Dấu hiệu: lỗi trường không hỗ trợ. Giảm thiểu: lỗi nêu tên trường hợp lệ. Dừng: nếu một mẫu trong cookbook bị từ chối.

## 5. Ràng buộc

- Test đỏ trước, sửa nhỏ nhất; không hạ sàn coverage, không nâng trần token, không regenerate golden để qua test.
- Test chỉ dùng repo, home và DB tạm; không đọc kho session thật của người dùng.
- Không ghi dữ liệu transcript, tên repo khác hay đường dẫn tuyệt đối vào mã, test hoặc tài liệu.
