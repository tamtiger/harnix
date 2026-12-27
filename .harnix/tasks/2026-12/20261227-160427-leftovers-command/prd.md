# `harnix leftovers`: trả lời "còn gì nữa không?"

## Vấn đề

Từ 1/11 người dùng hỏi "còn gì nữa không" 33 lần, 29 lần câu trả lời vẫn nêu thêm việc. Mỗi lần agent phải tự nhớ hoặc đọc lại nhiều file. Harnix đã ghi phần lớn thông tin đó trong task nhưng không có lệnh nào gom lại.

## Kết quả mong muốn

Một lệnh chỉ đọc liệt kê mọi thứ còn mở, kèm nơi ghi nó. Việc xử lý xong thì đánh dấu để không hiện lại.

## Dữ liệu thật trên repo này (87 task xong trong 30 ngày)

- 146 rủi ro được ghi. Phần lớn là lo ngại phòng xa dạng `Tripwire:`, không phải việc còn nợ.
- Lọc theo từ khóa rồi bỏ mục có `Tripwire` còn 20 mục, trong đó vài mục vẫn không phải nợ. Con số 28 báo trước đó là đếm thô.
- 15 evidence `skipped` tìm thấy đều là ghi chú replan do hệ thống sinh, không phải check bị bỏ qua. Không có tiêu chí nào được miễn.

Vì vậy từ khóa không được làm căn cứ chính. Từ nay việc còn nợ có tiền tố cố định; dữ liệu cũ nằm ở nhóm riêng "có thể còn nợ".

## Hợp đồng

`harnix leftovers [--days <1..3650>] [--limit <1..100>] [--include-done]` in một JSON gồm các nhóm:

| Nhóm | Nguồn |
|---|---|
| `openTasks` | task chưa `completed` hay `cancelled` |
| `owed` | rủi ro của task đã xong có chữ bắt đầu bằng `Còn nợ:` hoặc `Owed:` (không phân biệt hoa thường) |
| `maybeOwed` | rủi ro cũ không có tiền tố, khớp từ khóa và không có `Tripwire` hay "Dấu hiệu" |
| `unproven` | required check của task đã xong có evidence mới nhất là `skipped`, `mode: partial` hoặc `mode: code-only`; bỏ mục replan không có `checkId` |
| `git` | số file chưa commit, số commit chưa push, số stash; không có upstream hay Git lỗi thì ghi `unknown`, không ghi 0 |

Mỗi mục có `ref` dạng `<task-id>/<risk-id hoặc check-id>`, chữ gốc đã che secret và ngày. `summary` nêu tổng từng nhóm, số rủi ro khác không liệt kê và số task không đọc được. Mặc định đọc mọi thời điểm, kể cả kho lưu trữ; `--days` thu hẹp lại. `--limit` mặc định 20 mục mỗi nhóm, mới nhất trước; nhóm bị cắt có `truncated: true` và tổng thật. Đọc tối đa 5.000 task; vượt thì `status` là `partial`. Rủi ro của task đã hủy không được tính.

`harnix leftovers --done <ref>... --note "<vì sao>"` và `harnix leftovers --reopen <ref>...` ghi dấu.

### Dữ liệu lưu mới

`.harnix/workspace/<developer>/leftovers.jsonl`, chỉ ghi thêm, mỗi dòng: `schemaVersion: 1`, `generator`, `id`, `ref`, `action` (`done` hoặc `reopen`), `note` (3 đến 500 ký tự khi `done`), `recordedAt`. Trạng thái của một `ref` là dòng mới nhất của mọi developer; cùng thời điểm thì `reopen` thắng, để việc không bị giấu nhầm. File theo từng người nên không xung đột khi gộp nhánh. Không sửa `task.json` của task đã xong.

## Ngoài phạm vi

Tự sửa việc còn nợ, tạo task thay người dùng, đọc transcript, quét ghi chú `TODO` trong mã, gọi mạng, đổi TaskRecord.

## Giả định

- `validated`: `resolveSafeHarnixPath`, `listTaskIds` đọc được cả kho lưu trữ; bộ đọc journal chỉ đọc thư mục con `journal/`.
- `assumed`: agent sẽ gọi lệnh khi được hỏi, nếu khối luôn nạp nêu tên lệnh. ac-7 kiểm bằng phiên thật.
- `assumed`: agent ghi tiền tố `Còn nợ:` khi được hướng dẫn. Nếu sai, mục đó vẫn có thể rơi vào `maybeOwed`.
