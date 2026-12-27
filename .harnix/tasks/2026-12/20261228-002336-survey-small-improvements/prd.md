# PRD: năm cải tiến nhỏ từ khảo sát 28/12

## 1. Bối cảnh

Khảo sát tool tương tự và lý luận harness (`research/ecosystem-and-theory.md`) cho thấy harness nên thêm ít, và nên đưa lời nhắc vào đúng chỗ lệnh chạy thay vì viết thêm luật. Năm việc dưới đây độc lập: bỏ việc nào thì các việc còn lại vẫn làm được.

## 2. Yêu cầu

- **ac-1, góp ý trên ảnh giao diện (mới):** `harnix tool review-page --image <file>` (lặp lại được) nhúng ảnh PNG, JPEG hoặc WebP vào trang. Người dùng bấm lên ảnh để ghim góp ý; nút sao chép cho ra tên ảnh, số thứ tự ghim, vị trí theo phần trăm và lời góp ý.
- **ac-2, giới hạn an toàn của ảnh:** từ chối bằng exit 2 và không ghi trang khi file ở ngoài dự án (kể cả qua symlink), nội dung không phải ba định dạng trên, quá 6 ảnh, hoặc tổng ảnh vượt 3 MiB. Trang không gọi mạng và nói rõ chữ trong ảnh không được che.
- **ac-3, hook chạy lần cuối (mới):** trong dự án đã khởi tạo, mỗi lần hook context chạy sẽ ghi thời điểm cho nền tảng đó, tối đa một lần mỗi giờ. `harnix doctor` trả trường `hooks` gồm `platform` và `lastSeen` (hoặc `null`) cho bốn nền tảng có hook. `null` không phải lỗi và không đổi exit code. Lỗi ghi không làm hook hỏng.
- **ac-4, lời dặn đi theo subagent (mới):** mẫu prompt cho subagent có một dòng yêu cầu chép nguyên văn các giới hạn và điều cấm của người dùng. Hook Claude Code và reference `delegation` dùng cùng một mẫu.
- **ac-5, thoát vòng luẩn quẩn (cải tiến):** `harnix workflow --add-criterion <id> --text "<t>" --with-check "id=...;command=...;input=..."` tạo tiêu chí và check trong một lần lưu; sai một phần thì không lưu gì. Gợi ý của hai lỗi hiện nay nêu lệnh chạy được.
- **ac-6, bớt một reference bắt buộc (bớt đi):** checklist mà CLI in ở cổng `ready` chứa sẵn ba câu hỏi rủi ro (khó hoàn tác không, điều kiện nào phải đúng, dấu hiệu sớm và điểm dừng). Vì checklist chỉ hiện khi thiếu `--reviewed` hoặc khi `--dry-run`, lần chuyển `ready` thành công với `--reviewed` của task Full cũng in ba câu đó thành một dòng `notice:`. `harnix-plan` không còn bắt nạp `pre-ready-risk`; reference vẫn còn để đọc thêm.
- **ac-7:** không vượt trần token, không đổi schema TaskRecord, lint và toàn bộ test xanh.

## 3. Ranh giới

- Không proxy, không mở trình duyệt, không điều khiển trang đang chạy: ảnh lấy từ `browser check` hoặc người dùng tự chụp.
- Không thêm hook mới, không chặn lệnh, không ghi gì vào thư mục home.
- Không đổi luật giao việc cho subagent, không rút gọn hay sắp xếp lại `AGENTS.md` và khối luật toàn cục: các việc đó chờ người dùng quyết định. `AGENTS.md` chỉ được cập nhật để mô tả đúng hành vi mới.

## 4. Giả định và rủi ro

| Giả định | Trạng thái | Nếu sai |
|---|---|---|
| Người dùng muốn chỉ vào ảnh thay vì tả bằng lời | assumed | Tính năng không ai dùng; gỡ cờ `--image` |
| Hook có thể ghi một file nhỏ mà không chậm đáng kể | validated: hook đã ghi `context-cache` | Ghi thưa hơn |
| Đường đọc spec `--with-check` của `--init` dùng lại được | validated: `init-spec.ts` | Viết phần chuyển đổi riêng |
| `doctor` thêm một trường không làm hỏng nơi đang đọc JSON | assumed | Thêm trường là thay đổi cộng thêm; có test hợp đồng |

Hoàn tác: mỗi việc là một slice riêng, gỡ bằng một lần revert, không cần chuyển dữ liệu.
