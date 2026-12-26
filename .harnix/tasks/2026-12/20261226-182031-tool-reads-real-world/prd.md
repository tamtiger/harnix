# PRD: Tool đọc đúng OpenCode mới, thấy server localhost và lấy được trường JSON

## 1. Bối cảnh và vấn đề

Đọc 15 ngày session cho thấy ba tool trả lời sai hoặc thiếu trên dữ liệu thật: `session-report` báo OpenCode 0 session trong khi kho có 51 session thuộc cửa sổ (phần lớn là các lần chạy thử Harnix) (OpenCode đã chuyển sang bảng `session_v2`); `with-server` báo `server-timeout` khi server chỉ nghe `::1` (Vite mặc định); `peek` không lấy được một trường JSON nên agent viết script một dòng (khoảng 191 lệnh ngắn, 38 phiên, 7 repo). Riêng output của chính `harnix` bị đọc theo cách đó 103 lần ở 22 phiên. Máy này không có `jq`.

Bằng chứng và cách đếm: `research.md` của epic.

## 2. Phạm vi

- **Làm:** các tiêu chí ở mục 3.
- **Không làm:**
  - Không đọc bảng nào của OpenCode ngoài session, message và part (kho đó chứa cả token đăng nhập)
  - Không thêm ngôn ngữ truy vấn kiểu jq: chỉ đường dẫn trường, chỉ số mảng và `[]`
  - Không đọc SQLite hay PDF bằng `peek`

## 3. Tiêu chí nghiệm thu

- **ac-1**: Với kho OpenCode bố cục mới, `harnix tool session-report --platform opencode` đếm đúng số session, lượt, lệnh và lỗi tool trong cửa sổ
- **ac-2**: Session OpenCode có ở cả bố cục cũ và mới chỉ được đếm một lần; kho chỉ có bố cục cũ vẫn cho số như bản 3.1.1
- **ac-3**: Kho OpenCode có bố cục lạ trả lý do không đọc được thay vì báo 0 session
- **ac-4**: `node scripts/audit-agent-usage.mjs --agent opencode` đọc được session bố cục mới
- **ac-5**: `harnix tool with-server` nhận ra server chỉ nghe `::1` và chạy lệnh con; server nghe `127.0.0.1` vẫn chạy như cũ
- **ac-6**: `harnix tool port-who` và `with-server` cho cùng câu trả lời về một port chỉ bận trên `::1`
- **ac-7**: `harnix tool peek <file> --select <đường dẫn>` in đúng giá trị tại đường dẫn, gồm chỉ số mảng và `[]` cho mọi phần tử; đường dẫn không có thì thoát khác 0 và nêu các khóa có thật ở mức gần nhất
- **ac-8**: `harnix tool peek -` đọc JSON từ stdin, nên `harnix status --checks | harnix tool peek - --select <đường dẫn>` chạy được
- **ac-9**: Giá trị giống secret vẫn bị che trong output của `--select`; JSON lớn hơn phần mẫu 1 MB được từ chối kèm lý do thay vì trả kết quả thiếu

## 4. Quyết định và rủi ro

- **d-opencode-union**: Hợp hai bố cục OpenCode theo id và ưu tiên bản mới. Lý do: Trên máy thật có 130 session cũ, 127 mới, 75 id trùng: chỉ đọc một bảng thì thiếu, cộng cả hai thì đếm hai lần.
- **d-peek-flag**: Thêm cờ cho `peek` thay vì tool mới. Lý do: Cùng việc xem JSON; thêm một tool làm danh mục dài thêm mà agent vốn đã khó tìm.
- **r-opencode-schema** (medium): OpenCode đổi bố cục lần nữa. Dấu hiệu: tool báo lý do không đọc được. Giảm thiểu: ac-3. Dừng: khi cần đọc bảng ngoài ba bảng đã nêu.

## 5. Ràng buộc

- Test đỏ trước, sửa nhỏ nhất; không hạ sàn coverage, không nâng trần token, không regenerate golden để qua test.
- Test chỉ dùng repo, home và DB tạm; không đọc kho session thật của người dùng.
- Không ghi dữ liệu transcript, tên repo khác hay đường dẫn tuyệt đối vào mã, test hoặc tài liệu.
