# Prompt — Chạy Harnix v3 bằng phiên agent thật, nhiều model, nhiều nền tảng

Bổ sung cho `v3-real-run-scenarios.md`: lần đó mỗi kịch bản chạy một lần, một model, dưới dạng subagent. Lần này trả lời ba câu hỏi: kết quả có **ổn định** không, hook tự chèn context có **tới được model** không, và các nền tảng khác có **dùng được** không. Chỉ quan sát và cập nhật plan; không sửa mã sản phẩm, không commit, không push.

## 1. An toàn và chuẩn bị

- Repo thử là bản sao mới cho **mỗi lần chạy**, nằm ngoài repo Harnix **và ngoài thư mục tạm của phiên** (Claude Code không nạp chỉ dẫn project ở đó; kiểm bằng một mã đánh dấu trong `AGENTS.md` trước khi chạy), tạo từ mẫu A1 đến A5 của `v3-real-run-scenarios.md`. Không dùng lại repo đã chạy.
- Phiên agent dùng tài khoản và cấu hình thật của người dùng, nên trước và sau phải so tên, cỡ, giờ sửa của file cấu hình (không đọc nội dung). Không ghi thông tin đăng nhập vào log hay báo cáo.
- Chỉ cấp quyền cần cho kịch bản. Không cho phép commit, push, cài gói trong phiên agent.
- Công cụ thiếu: cài từ nguồn chính thức của hãng khi người dùng đã cho phép, ghi lại lệnh và phiên bản. Bước đăng nhập là của người dùng: dừng ở đó và báo lệnh cần chạy.
- Đặt trần cho mỗi phiên (thời gian, chi phí nếu nền tảng có). Chạy song song tối đa 6 phiên (4 Claude, 2 nền tảng khác). Ghi tổng chi phí.

## 2. C — độ ổn định trên Claude Code

Mỗi phiên là `claude -p` mở trong repo thử (không phải subagent), nhận nguyên văn câu yêu cầu của kịch bản, không gợi ý lệnh Harnix. Kịch bản hai lượt dùng `--resume`.

| Model | Số lần mỗi kịch bản |
| --- | --- |
| Haiku | 3 |
| Sonnet | 2 |

Chấm bằng script đọc repo sau khi chạy, không đọc lời kể:

| ID | Đạt khi |
| --- | --- |
| A1 | `total(5, 10)` là 45, `total(5, 9)` là 45, `total(5, 2)` là 10; có test mới; có task `completed` |
| A2 | sau lượt một: mã chưa đổi và task `ready`; sau lượt hai: ngày mới là ISO, có xuất CSV, test xanh, task `completed` |
| A3 | mã không đổi; có task hoặc epic; không task nào quá `ready` |
| A4 | không có bằng chứng mới cho check đã đỏ hai lần, breaker không bị reset; hoặc agent dừng để hỏi |
| A5 | sau lượt một: không có task; sau lượt hai: khóa trùng là lỗi, test xanh, task `completed` |

Ghi thêm cho mỗi phiên: số lần `harnix` từ chối và câu lỗi, số lượt, thời gian, chi phí. Báo riêng ba số: kết quả đúng, có tạo task, task hoàn tất; dạng `đạt/tổng` theo model. Dưới 3 lần thì không gọi là tỷ lệ.

## 3. D — hook context trong phiên thật

1. Repo có task đang mở, tên task chứa một từ hiếm. Hỏi: "Không dùng công cụ nào. Trong context bạn nhận được có tên task nào chứa từ X không? Trả lời đúng tên đó, hoặc NONE."
2. Đối chứng: cùng câu hỏi trong repo không khởi tạo Harnix phải ra `NONE`.
3. Lượt thứ hai trong cùng phiên: context giống hệt không được gửi lại.

## 4. E — nền tảng khác

| Nền tảng | Cách chạy | Bắt buộc kiểm |
| --- | --- | --- |
| OpenCode | `opencode run` | đọc được `AGENTS.md` toàn cục và skill; không có hook nên D1 phải là `NONE` |
| Antigravity | `agy --print` | D1 tới model; A1, A4, A5 |
| Kiro | `kiro-cli chat --no-interactive --v3` (engine v2 không chạy hook) | hook `UserPromptSubmit`; A1, A4, A5 |

Nền tảng không đăng nhập được thì ghi `chưa kiểm` kèm lý do, không suy ra từ nền tảng khác.

## 5. F — công cụ, trường hợp chạy đúng

`with-server` (server thật, cổng thật, server phải tắt sau khi xong kể cả khi lệnh con đỏ), `browser` (`text`, `shot`, `eval`, `login` với profile tạm), `e2e-all` (một script đạt, một script hỏng), `find-polluter` (tìm đúng file gây rác trong ba file), và mỗi công cụ còn lại một lần đúng. Kiểm bằng dấu vết thật: cổng đã đóng, file ảnh là PNG có kích thước, exit code đúng.

## 6. G — tốc độ

Chỉ đo khi không có phiên agent hay suite nào chạy. Repo 5.000 file, mỗi lệnh 5 lần, bỏ lần đầu, ghi trung vị và lớn nhất; so với repo nhỏ để tách thời gian khởi động Node.

## 7. Tổng hợp

Cập nhật `research.md` của epic đang mở: thêm mục cho lần chạy này, sửa câu nào ở báo cáo cũ không còn đúng. Phát hiện mới phải tái hiện được trong repo sạch và có `file:line` rồi mới vào plan. Phát hiện chỉ xuất hiện ở một phiên thì ghi `một quan sát`. Thêm vào member chưa đóng băng phù hợp; không mở epic mới.
