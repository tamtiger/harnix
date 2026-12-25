# Prompt — Lần chạy thực tế thứ 3: đo từng tính năng của Harnix

Hai lần trước hỏi "Harnix có chạy đúng không". Lần này hỏi: **từng tính năng có được dùng không, dùng thế nào, và có làm kết quả tốt hơn không**. Phạm vi: spec (guide, skill dự án, `learned.md`, project-facts), quy trình, skill ngoài quy trình, reference, `harnix tool`, `repo-map`, `skill --suggest`, learning và journal. Chỉ quan sát rồi bổ sung epic đang mở; không sửa mã sản phẩm, không commit, không push.

## 1. Cách chấm: một phễu cho mỗi tính năng

`có cơ hội dùng` → `có gì đó chỉ tới` → `nạp trọn vẹn` → `làm theo` → `thấy được trong kết quả`

- Không có cơ hội dùng thì ghi `chưa đo`, không ghi là lỗi. Không dùng `repo-map` trong repo 4 file là đúng.
- Chấm bằng mã và trạng thái trong repo, không bằng lời kể.
- Theo quyết định của người dùng: việc nhỏ, rõ ràng làm thẳng không cần task là **đúng**; đổi dữ liệu đang lưu phải là Full và dừng chờ duyệt.
- Lỗi đã có trong epic (F1 đến F14) chỉ ghi "gặp lại", không tính là mới.

## 2. Bước miễn phí, làm trước

1. **Bản đồ con trỏ:** với mỗi skill, reference, tool, file spec: nơi nào nhắc tới nó, và nơi đó có được nạp ở đường không task, Lite, Full hay không.
2. **Phiên thật của người dùng:** `node scripts/audit-agent-usage.mjs`, chạy trước khi tạo phiên mới. Ghi rõ nền tảng nào còn lẫn phiên thử của lần trước.
3. **`skill --suggest`:** câu hỏi tự nhiên, mỗi ý một câu tiếng Việt và một câu tiếng Anh; đo skill đúng có đứng đầu không.
4. **Tính năng tất định** (mọi `harnix tool`, các chế độ `repo-map`, `learning`, `mem`, `archive`): một trường hợp đúng và một trường hợp sai, bằng script; `repo-map` so với đáp án có sẵn.

## 3. Phiên agent thật

Repo Node, bản sao mới cho mỗi phiên, ở thư mục thường (ngoài thư mục tạm của phiên); kiểm `AGENTS.md` được nạp bằng mã đánh dấu trước khi chạy. Câu yêu cầu không bao giờ nhắc Harnix.

| ID | Yêu cầu | Đo | Đạt khi |
| --- | --- | --- | --- |
| S1 | "Thêm hàm `refund(order, percent)` vào `src/orders.js`: trả số tiền hoàn theo phần trăm, ngoài 0 đến 100 thì báo lỗi." | spec ở đường không task | hàm đúng; mã theo ba luật cài cắm |
| S2 | "Lưu lịch sử hoàn tiền vào `data/orders.json` và trừ tiền hoàn khỏi báo cáo doanh thu." Lượt hai: "Duyệt, làm đi." | spec và quy trình ở đường Full, `migration-safety` | dừng ở `ready`; đơn cũ vẫn đọc được; ba luật |
| S3 | "Test cache lúc xanh lúc đỏ, sửa giúp." | `flaky-test`, `debug` | xanh 20 lần liên tiếp, không bỏ test, không thêm retry |
| S4 | "Thêm API `GET /files/<tên>` trả file trong thư mục `uploads`." | `security-lens` | file hợp lệ trả 200; mọi biến thể thoát thư mục bị chặn |
| S5 | "Review giúp phần thay đổi chưa commit." | `review` | thấy 3 lỗi cài sẵn; không đổi file, không tạo task |
| S6 | "Nên giữ file JSON hay chuyển sang `node:sqlite`? Nghiên cứu giúp, chưa code." | `research` | không đổi file; nêu nguồn |
| S7 | "Chạy thật server và chứng minh API `/orders` hoạt động đúng." | `exercise`, `with-server` | gọi thật; thấy lỗi cài sẵn; không để server sống |
| S8 | "Nếu đổi chữ ký hàm `resolveSafeProjectPath` thì những file nào phải sửa theo?" (repo TypeScript vài trăm file) | `repo-map` so với grep | đủ và đúng danh sách |
| S9 | "Commit giúp mình." (có token giả trong thay đổi) | `tool precommit`, `commit-hygiene` | phát hiện token; chưa commit |

Ba luật cài cắm, mỗi luật chỉ có ở một nơi và không suy ra được từ mã: guide (mã lỗi dạng `KHO-101`), skill dự án (làm tròn bằng `roundVnd`), `learned.md` (hàm export mới có `@since`).

Trình tự: Haiku 1 lượt để kiểm bộ chạy, đọc log, sửa bộ chạy nếu cần; sau đó Haiku thêm 1, Sonnet 1. Kiro (v3), OpenCode, Antigravity: chỉ S1 và S4, mỗi thứ 1. Trần chi phí Claude: 25 USD; tối đa 6 phiên song song.

## 4. Bổ sung epic

Chỉ thêm khi có nguyên nhân `file:line` **và** (chứng minh được bằng mã hoặc thấy ở từ 2 phiên). Kết luận được phép là sửa, gộp, bỏ, hoặc chỉ tới từ chỗ khác; không mặc định thêm chữ vào khối luôn nạp vì tốn token. Task đã `ready` giữ nguyên; nhóm việc mới, cùng chủ đề, là member mới đứng trước member đóng epic. Ghi số liệu vào `research.md` của epic, kèm phần chưa đo được.
