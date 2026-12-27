# Audit session 11/12 đến 26/12/2026: tool còn thiếu, lỗi Harnix, hướng dẫn dùng tool

Mọi repo khác được thay bằng bí danh `R1`, `R2`... Tài liệu này chỉ có số đếm và nhận xét, không trích prompt, mã hay đường dẫn của repo khác.

## Độ phủ

| Agent | Phiên thật | Ghi chú |
|---|---|---|
| Claude Code | khoảng 35 phiên chính, 154 phiên phụ | 8 repo khác và chính harnix; bỏ 5 file rỗng và phiên audit này |
| Antigravity | 17 | bỏ 18 lần chạy thử |
| OpenCode | 3 phiên chính, 4 phiên phụ | bỏ 44 lần chạy thử |
| Kiro | 1, không có lệnh nào | bỏ 65 lần chạy thử; không kết luận gì được về Kiro |
| Codex | 0 | không có phiên trong cửa sổ |
| Cursor, Copilot, Cline, Continue | 0 | không tìm thấy transcript |

Giới hạn: 14 lượt đọc đã xem hết bản rút gọn của các phiên, không phải bản gốc. Bản rút gọn cắt tin nhắn dài, lệnh dài và nội dung file mà agent đọc. Vì vậy số đếm lấy từ dữ liệu trích ở mức lệnh, còn nhận xét của lượt đọc chỉ dùng để tìm chỗ cần tái hiện.

## Tool đã có nhưng không được dùng

Chỉ tính phiên ở repo khác có dùng Harnix, từ 13/12/2026 (một ngày sau khi `harnix tool` ra mắt): 36 phiên chính và 91 phiên phụ. "Cơ hội" là phiên có làm tay đúng việc của tool, nhận ra bằng mẫu lệnh nên là ước lượng.

| Tool | Cơ hội (chính / phụ) | Có dùng (chính / phụ) |
|---|---|---|
| `run-summary` | 15 / 48 | 0 / 0 |
| `peek` | 18 / 12 | 0 / 0 |
| `guard` | 14 / 13 | 0 / 0 |
| `office-text` | 3 / 2 | 0 / 0 |
| `env-check` | 4 / 0 | 0 / 0 |
| `text-check` | 3 / 0 | 0 / 0 |
| `redact` | 2 / 0 | 0 / 0 |
| `precommit` | 25 / 0 | 6 / 0 |
| `port-who` | 14 / 12 | 3 / 4 |
| `with-server` | 7 / 9 | 5 / 5 |
| `browser`, `e2e-all` | 8 / 6 | 9 / 5 |

Con số nêu giữa chừng trong chat ("0 lần trong 173 phiên") tính cả phiên có trước khi tool ra mắt, nên bảng này thay cho nó. Kết luận không đổi: bảy tool chưa được gọi lần nào.

Nguyên nhân nhìn thấy được trong mã 3.1.1:

- Khối luật luôn nạp không nhắc `harnix tool`; `workflow.md` có một dòng nhưng chỉ được đọc khi có task.
- Reference `tools` của `harnix-verify` được mở 0 lần.
- `harnix skill --suggest` không trả tool nào.
- 10 trên 16 tool không có ví dụ trong `--help`; gõ sai tên tool không có gợi ý tên gần đúng.
- Ngược lại, tool được skill nhắc đúng lúc thì có dùng: `with-server`, `browser`, `e2e-all`.

## Skill `harnix-research` không được dùng

Đếm trên transcript Claude Code của 16 ngày (41 phiên chính và các phiên phụ), không tính phiên audit này.

- Skill được nạp 0 lần, bằng cả hai cách (`Skill` và `harnix skill`). Reference `scouting-isolation` cũng 0 lần.
- Có 17 tin nhắn khớp từ khóa, trong đó ít nhất 7 là yêu cầu research thật ở 3 repo. Trong 7 yêu cầu đó, câu trả lời cuối có link nguồn ở 2.
- 18 lần giao subagent có nhắc web: 16 lần có yêu cầu nguồn, 3 lần yêu cầu tìm bằng chứng ngược, 0 lần nhắc skill. 13 phiên phụ có tìm web, không phiên nào nạp skill.

Nội dung skill về nguồn, phản biện và điểm dừng là tốt. Ba chỗ yếu:

1. Đường dẫn tới skill: khối luật chỉ nhắc nó ở nhánh không cần task, còn yêu cầu thật thường gộp research với lập task. `harnix-plan` chỉ nhắc nó cho một ẩn số.
2. Phạm vi: skill chọn một ẩn số quan trọng nhất và không ghi file ở chế độ độc lập, trong khi người dùng hay cần khảo sát rộng hoặc cần file.
3. Gợi ý: câu tiếng Việt không có chữ research ("tìm hiểu thư viện nào phù hợp", "so sánh các giải pháp", "tìm hiểu trên internet") không trả skill nào.

Quan hệ nhân quả là suy luận; member 4 đo lại trước và sau.

## Việc lặp lại chưa có tool

| Việc | Tần suất | Quyết định |
|---|---|---|
| Lấy một trường từ JSON bằng script một dòng | khoảng 191 lệnh ngắn, 38 phiên, 7 repo; 103 lệnh ở 22 phiên đọc output của `harnix` | Làm: `peek --select` và stdin |
| Chứng minh test bắt được lỗi (gỡ bản sửa hoặc làm sai mã rồi chạy test) | 19 phiên, 6 repo, đều là Claude Code | Đề xuất: `prove-test` trên bản sao; cần người dùng duyệt vì nới ranh giới ghi |
| Đọc SQLite | 126 lệnh, 7 phiên, chỉ R1 và harnix | Hoãn: chưa đủ repo |
| Lấy chữ từ PDF | 20 lệnh, 6 phiên, 4 repo | Hoãn: cần phụ thuộc mới |
| Chụp nhiều kích thước màn hình và dò lỗi trang | tập trung ở R2, nhưng việc báo xong khi giao diện còn sai gặp ở nhiều repo | Làm: `browser check`, sau khi đọc demolab (`research-demolab.md`) |
| Ảnh khi `e2e-all` lỗi | tập trung ở R2 | Hoãn: một repo |
| Sửa file bằng script Python hoặc Node | 1420 lệnh, 67 phiên, 9 repo; 28 lần có lỗi ngay sau | Bác: đã có công cụ Edit, và tool sẽ phải ghi mã nguồn |
| Đặt `PYTHONUTF8` trước lệnh | 901 lệnh, 32 phiên | Bác: đặt một lần ở biến môi trường của máy |
| Chờ subagent bằng `sleep` | rải rác | Bác: thói quen của model |

## Lỗi và ma sát của Harnix

| Vấn đề | Trạng thái trên 3.1.1 | Xử lý |
|---|---|---|
| `session-report` và script audit chỉ đọc bảng cũ của OpenCode | còn mở, đã tái hiện | member 1 |
| `with-server` không thấy server chỉ nghe `::1` | còn mở, đã tái hiện | member 1 |
| `--batch` bỏ qua `cwd` và trường lạ trong check | còn mở, đã tái hiện | member 2 |
| `--input "a+b"` được lưu thành một glob | còn mở, đã tái hiện | member 2, chỉ nhắc |
| Glob khớp 0 file và `&&` trong lệnh check không được nhắc lúc khai báo | còn mở, đã tái hiện | member 2, chỉ nhắc |
| Không cất riêng được task đã hủy | còn mở, 4 repo xóa tay | member 2 |
| Nhắc uỷ thác lặp ở mọi lần gọi subagent | còn mở, thấy 14 lần trong một lượt | member 4 |
| Bộ ngắt mạch đếm crash (exit 134) như test đỏ | còn mở, đã tái hiện | người dùng quyết định: crash cũng có thể là lỗi thật |
| `with-server` trả JSON của lệnh con dạng escape trong `tail` | còn mở | hoãn |
| `browser` không tìm thấy Playwright cài global | đã sửa | không |
| `--tick` với thẻ trùng, `harnix tool --help`, `browser --help` | đã sửa | không |
| "Task path is unsafe" không nêu trường | đã sửa, đã thử lại với `../` và đường dẫn tuyệt đối | không |

`--replace-check` ở R2 và R5 được agent chạy khi tin nhắn gần nhất là thông báo của hệ thống; ở R3 người dùng vừa đồng ý một việc. Dữ liệu không đủ để nói các lần đó có phép hay không.

## Đối chiếu quyết định cũ

- `AGENT_USAGE_AUDIT.md` đã chốt danh sách id nhận dấu `+`. Glob thì khác: `+page.svelte` là tên file hợp lệ, nên chỉ nhắc, không tách.
- `HARNESS_RESEARCH.md` bác worktree bắt buộc và mọi thay đổi Git tự động, nên `prove-test` dùng bản sao thường, không dùng `git worktree` hay `git stash`.
- `prove-test` không phải cổng bắt buộc; `HARNESS_RESEARCH.md` đã bác vòng kiểm tra đối kháng chạy tự động.

## Chưa xác minh

- Mẫu lệnh đếm "cơ hội" có thể đếm thừa, nhất là `peek`, `guard` và `precommit`.
- Chưa đo gợi ý mới có làm agent dùng tool nhiều hơn không; member 4 đo trước và sau.
- Chưa đo thời gian tạo bản sao trên dự án lớn.

## Đo trước và sau với agent thật (2026-12-26, task tool-discovery-guides)

Mỗi vòng 24 phiên thật: 8 yêu cầu tiếng Việt, mỗi yêu cầu một phiên trên Claude Code (Haiku), Kiro (v3) và OpenCode, repo mới cho từng phiên, câu hỏi không nhắc tên tool hay skill. "Trước" là 3.2.0-dev.4. Đếm bằng script đọc nhật ký phiên, không dựa vào lời kể.

| Nhóm | Trước | Sau, vòng 1 | Sau, vòng 2 (thêm dòng nhắc research trong hook) |
| --- | --- | --- | --- |
| Cần tool: log test dài, file xlsx, trang trên điện thoại | 0/9 | 6/9 | 6/9 |
| Cần research, có nạp `harnix-research` | 0/9 | 4/9 | 7/9 |
| Phiên có nạp skill và câu trả lời có link nguồn | không có | 4/4 | 7/7 |
| Không cần tool nhưng vẫn gọi | 0/6 | 0/6 | 0/6 |

- **OpenCode không gọi tool lần nào (0/6 qua hai vòng)**, dù khối luật có nêu: nền tảng này không có hook. Nó vẫn nạp `harnix-research` ở cả 6 phiên research.
- **Kiro bỏ qua `harnix-research` ở 2 trên 3 yêu cầu vòng 2**: một lần trả lời từ kiến thức sẵn có, một lần đọc thẳng trang chính thức.
- **Giới hạn:** mỗi ô chỉ một phiên mỗi vòng nên là số đếm, chưa phải tỷ lệ ổn định. Khối luật toàn cục trên máy đo vẫn là bản cũ; phần mới tới agent qua `AGENTS.md` của repo thử và hook.
- **Mẫu nhắc `run-summary`:** khớp 1.205 trên 18.224 lệnh shell của 15 ngày gần đây; mọi lệnh khớp đều có một trình chạy test hoặc build. Vì vậy dòng nhắc chỉ hiện một lần mỗi phiên.

## Đo lại với 3 phiên mỗi ô (2026-12-27, 3.2.0 so với 3.2.1)

Cùng 8 yêu cầu, 3 nền tảng, 3 lần mỗi ô: 72 phiên mỗi bản. Bản global trên máy trùng với bản đang đo. 3.2.1 tách tool và research thành hai luật riêng, mỗi tình huống kèm lệnh chạy được.

| Nền tảng | Tự dùng đúng tool: 3.2.0 | 3.2.1 | Tự nạp `harnix-research`: 3.2.0 | 3.2.1 |
| --- | --- | --- | --- | --- |
| Claude Code (Haiku) | 7/9 | 9/9 | 8/9 | 9/9 |
| Kiro v3 | 9/9 | 9/9 | 4/9 | 7/9 |
| OpenCode | 1/9 | 8/9 | 9/9 | 9/9 |
| Tổng | 17/27 | 26/27 | 21/27 | 25/27 |

- Gọi tool khi không cần: 0/18 ở cả hai bản.
- Phiên lỗi hạ tầng vẫn tính vào bảng: 3.2.1 có một phiên Kiro thoát 1 sau 7 giây và hai phiên OpenCode quá 7 phút; 3.2.0 có một phiên Kiro quá 7 phút.
