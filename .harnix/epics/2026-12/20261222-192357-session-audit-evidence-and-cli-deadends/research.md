# Audit session 15/12 đến 22/12/2026

Repo được gọi bằng bí danh. Số đếm lấy trên một máy, cỡ mẫu nhỏ.

## Độ phủ

- 20 session thuộc repo Harnix: 13 session độc lập và 7 session subagent của Antigravity (`R1-S03` đến `R1-S08`, `R2-S02`; suy ra vì không có tin nhắn người dùng). Claude Code 11, Antigravity CLI 9. Subagent của Claude đọc kèm session cha.
- Bỏ qua: 2 session Antigravity không xác định được repo, 4 session Claude không có sự kiện trong cửa sổ, 1 session chạy audit này.
- Kiro, Codex, OpenCode: không có session trong cửa sổ (OpenCode kiểm bằng truy vấn trực tiếp). Antigravity Desktop: không có transcript mới. Cursor: không hỗ trợ.
- Cả 20 session được 5 subagent model rẻ đọc hết **bản trích**. Bản trích cắt thân file và output dài, nên đây không phải đọc toàn văn; transcript gốc chỉ được mở lại cho phát hiện đưa vào plan.
- Phiên bản harnix của từng session chỉ suy ra từ ngày (2.46 đến 2.49), không xác minh được CLI đã cài.
- Số của `audit-agent-usage.mjs --since` không dùng làm số tuần: `--since` lọc theo lần ghi file cuối nên đếm cả sự kiện cũ và session hiện tại.

Đếm lại theo timestamp sự kiện: 676 lệnh `harnix` qua shell, 46 bị từ chối (6,8%), 45 lần finish, 13 lần lưu replan, 108 task tạo từ 15/12 ở 8 repo (số dưới, quét trước khi tạo epic này). Quét lại đệ quy không thấy task `cancelled` nào, nên con số "2 task bị hủy" của một subagent chưa được xác nhận.

## Ledger

| Session | Agent | Khoảng thời gian | KB bản trích | Subagent | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| R1-S01 | claude | 12-16 đến 12-20 | 120 | 0 | read |
| R1-S02 | antigravity | 12-17 | 13 | 0 | read |
| R1-S03 đến S08 | antigravity | 12-17 | 97 | 0 | read |
| R1-S09 | claude | 12-21 | 21 | 0 | read |
| R2-S01, S02 | antigravity | 12-17 | 36 | 0 | read |
| R3-S01 | claude | 12-16 | 97 | 0 | read |
| R3-S02 | claude | 12-19 đến 12-21 | 81 | 0 | read |
| R4-S01 | claude | 12-16 | 14 | 0 | read |
| R5-S01 | claude | 12-16 | 4 | 0 | read |
| R7-S01 | claude | 12-17 đến 12-20 | 321 | 23 | read |
| R8-S01 | claude | 12-17 đến 12-20 | 419 | 10 | read |
| harnix-S01 đến S03 | claude | 12-16 đến 12-21 | 110 | 0 | read |

## Còn mở, đưa vào plan

| Phát hiện | Bằng chứng đã kiểm lại | Nhãn | Member |
| --- | --- | --- | --- |
| Required check chạy script trong `.harnix/tmp` ngoài `inputs` | quét `task.json`: 12 check, 11/108 task, 4/8 repo; `R1-S01` nới script so sánh cho đến khi xanh | còn mở | 1 |
| File giao diện đổi mà không có check exercise | 13/22 task đã hoàn thành (nhận theo đường dẫn, heuristic) | còn mở, độ chắc trung bình | 1 |
| `--outline` không có symbol mà không nêu lý do; thư mục làm đích trả `skipped` | 12/121 lệnh repo-map rỗng, `not-found` hoặc `skipped`, khoảng 6 là `ready` không symbol; 2 trường hợp chạy lại được là symbol không khai báo trong file | còn mở | 2 |
| `Task path is unsafe.` không nêu đường dẫn | tái hiện với `/` cuối, `./`, `\`; `[]` vẫn được nhận | còn mở | 3 |
| `harnix tool --help` báo tool lạ | tái hiện; 3 lần trong 1 session | còn mở | 3 |
| `isSafeRepositoryPath` định nghĩa hai nơi (`doctor/project-tasks.ts`, `tasks/task-validate-common.ts`) | đọc mã | refactor thuần | 3 |
| Câu lặp giữa `workflow.md` và skill, hai file đã hết chỗ token | 39 cặp câu gần giống (so khớp từ, gồm cả lặp có chủ ý) | refactor | 4 |

Thứ tự: 1 (độ tin của bằng chứng), 2, 3, 4. Bốn member vì member 4 là refactor theo yêu cầu, có check và rủi ro riêng.

Nguyên nhân một phần của phát hiện đầu nằm ở hướng dẫn của Harnix: khối toàn cục cho phép đặt test harness trong `.harnix/tmp/`.

Advisory exercise hiện có: thấy xuất hiện trong transcript chính của `R2-S01`, `R8-S01`, `harnix-S02`, `harnix-S03`; không thấy trong `R1`, `R3`, `R7`. Transcript subagent chưa được quét cho mục này.

## Đã sửa nhưng chưa đo lại (2.49.0)

Đường dẫn ghép bằng dấu phẩy; test liên kết Markdown quét `.harnix/tmp`; nhắc `harnix-review` đến muộn (review bị bỏ trước finish còn thấy nhiều ở `R3`); prompt subagent thiếu lệnh repo-map. Đo lại sau ít nhất một tuần dùng 2.49.0.

## Hoãn

- Agent dùng grep thay `repo-map`, pipe làm cụt skill (31 trên 62 lần pipe thiếu dòng kết thúc): đã có hook nhắc; chưa có cơ chế khác được chứng minh.
- 12 task `followUpOf` không epic ở 4 repo: đã có `notice:`; cần biết vì sao agent bỏ qua.
- Luật người dùng nói trong chat bị quên giữa các session (`R1`): learning chỉ lấy từ task đã finish; auto-memory đã bị bác trong `HARNESS_RESEARCH.md`.
- Cổng ready đòi input phủ nguồn và test: lỗi ready hay gặp nhất (4 lần, 3 session) nhưng thông điệp đã nêu cách sửa.
- `--body` trả `skipped` khi chưa có cache: chỉ gặp khi tự tái hiện, rào chắn là cố ý và hint đã nêu `--refresh`.
- `repo-map --changed HEAD` quá 120 giây, `--outline` rỗng trong repo lồng, finish trước khi suite xong: không tái hiện được hoặc không đủ dữ liệu.
- Refactor: `user-paths.ts` (300 dòng code) và `workflow-handlers.ts` (296) sát trần nhưng plan không chạm. Lượt rà trùng lặp chỉ gồm khối luôn nạp, `workflow.md` và skill plan, implement, verify; chưa rà reference, skill khác hay `docs/`.

## Không đổ cho Harnix

Commit ngay sau yêu cầu mà chưa cho xem diff (1 lần); subagent ghi vào database thật trái chỉ dẫn (1); ghi dữ liệu không qua task (2); ghi state thật trước khi tách bản nháp (1); poll bằng `sleep`; lỗi mã hóa console Windows; giới hạn tốc độ và bộ lọc an toàn của nền tảng.

## Đang hoạt động tốt, giữ nguyên

Cổng commit và điểm dừng `ready` được tôn trọng ở phần lớn session; thông báo lỗi kèm hint giúp sửa ngay lượt sau; `--run-checks ... --finish` một lệnh; `--init-epic --dry-run`; digest từ chối evidence khi input đổi giữa lúc chạy; `--dry-run` của ready bắt được thiếu sót trước khi code.

## Research Internet

Không tìm: các đề xuất đều xuất phát từ hành vi nội bộ đã tái hiện, không còn câu hỏi mở cần nguồn ngoài.

## Chưa xác minh

- Thiếu exercise có gây ra các lần người dùng phải sửa sau finish hay không.
- Nguyên nhân cụ thể của từng lần `--outline` rỗng.
- Phiên bản harnix đã cài trong từng session.
