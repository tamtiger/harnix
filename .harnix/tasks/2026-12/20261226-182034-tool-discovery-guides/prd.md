# PRD: Agent tự tìm ra tool phù hợp ở mọi nền tảng

## 1. Bối cảnh và vấn đề

Tính từ khi `harnix tool` ra mắt, trong 36 phiên chính và 91 phiên phụ có dùng Harnix ở repo khác, `run-summary`, `peek`, `guard`, `office-text`, `env-check`, `text-check` và `redact` không được gọi lần nào, dù riêng `run-summary` có 63 phiên làm tay đúng việc đó. Reference `tools` được mở 0 lần. Tool được skill nhắc đúng lúc thì có dùng (`browser` và `e2e-all` ở 14 phiên). Người dùng từng phải hỏi vì sao đã có `harnix tool` mà agent vẫn đòi cài Playwright. Khối luật luôn nạp không nhắc `harnix tool`, `skill --suggest` không trả tool, 10 trên 16 tool không có ví dụ trong `--help`.

Skill `harnix-research` cùng cảnh: 0 lần nạp trong 16 ngày, dù có ít nhất 7 yêu cầu research thật và 13 phiên phụ có tìm web. Khối luật chỉ nhắc skill này ở nhánh không cần task, và phần mô tả hẹp vào một ẩn số.

Bằng chứng và cách đếm: `research.md` của epic.

## 2. Phạm vi

- **Làm:** các tiêu chí ở mục 3.
- **Không làm:**
  - Không nâng trần token nào
  - Không thêm từ vào mô tả skill để đạt điểm định tuyến
  - Không chặn lệnh nào; mọi gợi ý chỉ là thông tin
  - Không ép dùng `guard` hay `redact`: chưa có bằng chứng agent gây hại vì thiếu chúng

## 3. Tiêu chí nghiệm thu

- **ac-1**: Trong repo có Harnix, hook context in một dòng nêu `harnix tool` cùng vài tình huống dùng, kể cả khi không có task
- **ac-2**: Khối luật luôn nạp nhắc `harnix tool` cho nền tảng không có hook và vẫn trong trần 1540 token
- **ac-3**: `harnix skill --suggest` trả tool phù hợp cùng lệnh `--help` của nó; với bộ 16 câu tình huống (8 tiếng Việt, 8 tiếng Anh), tool đúng đứng đầu trong ít nhất 13 câu
- **ac-4**: Với bộ 8 câu không cần tool, `harnix skill --suggest` không trả tool nào trong ít nhất 7 câu
- **ac-5**: Trên Claude Code, lệnh test hoặc build nối vào `tail`, `head` hoặc `grep` nhận một dòng nhắc `run-summary`, tối đa một lần mỗi phiên; lệnh khác không bị nhắc
- **ac-6**: Nhắc uỷ thác khi gọi subagent chỉ hiện một lần mỗi phiên thay vì lặp ở mọi lần gọi
- **ac-7**: `harnix tool <tên> --help` của mọi tool có một ví dụ, và mỗi ví dụ chạy được trên fixture
- **ac-8**: Gọi tên tool không có thật trả hint nêu tool gần nghĩa nhất khi có, ví dụ `screenshot` dẫn tới `browser`
- **ac-9**: Agent thật nhận yêu cầu không nhắc tên tool: số phiên tự gọi đúng tool tăng so với bản trước khi sửa, cùng kịch bản và cùng số phiên; ở kịch bản không cần tool, tối đa 1 trong 6 phiên gọi thừa
- **ac-10**: Khối luật luôn nạp yêu cầu nạp `harnix-research` trước khi tìm trên web, kể cả khi research chỉ là một phần của task; khối vẫn trong trần 1540 token
- **ac-11**: `harnix skill --suggest` đưa `harnix-research` lên đầu trong ít nhất 7 trên 8 câu tiếng Việt về tìm hiểu, so sánh, khảo sát hoặc tìm trên mạng, gồm cả câu không có chữ research; 4 câu không cần research thì không trả skill này
- **ac-12**: Skill `harnix-research` có reference cho khảo sát rộng: chia 3 đến 5 câu hỏi không chồng nhau, mỗi subagent tối đa 12 lượt tìm và trả kết quả dở kèm chỗ còn thiếu khi hết lượt, trích nguyên văn cho số quan trọng, một lượt bổ sung, làm tuần tự khi không có subagent; báo cáo có tóm tắt đầu, link tại chỗ và mục chưa giải quyết; được ghi file khi người dùng yêu cầu file
- **ac-13**: Agent thật nhận 3 yêu cầu research tiếng Việt: số phiên nạp `harnix-research` tăng so với bản trước khi sửa, và câu trả lời cuối của mọi phiên có nạp skill đều có link nguồn

## 4. Quyết định và rủi ro

- **d-channels**: Đưa gợi ý vào hook, khối luôn nạp và `--suggest`, không chỉ sửa reference. Lý do: Reference `tools` được mở 0 lần nên sửa riêng nó không tới được agent.
- **d-hook-state**: Chống lặp theo phiên cần một slot nhỏ trong `.harnix/tmp/`. Lý do: Hook PreToolUse hiện không giữ trạng thái; nếu test hợp đồng cấm ghi thì bỏ ac-6 và báo người dùng thay vì nới test.
- **r-tip-noise** (medium): Gợi ý làm agent gọi tool thừa. Dấu hiệu: kịch bản không cần tool có hơn 1 trong 6 phiên gọi. Giảm thiểu: đo trước và sau. Dừng: bỏ gợi ý gây thừa rồi đo lại một lần.
- **r-token** (medium): Khối luôn nạp đã sát trần 1540. Dấu hiệu: `instruction-budget` đỏ. Giảm thiểu: rút chữ trùng. Dừng: nếu phải bỏ một luật đang được test ghim thì hỏi người dùng.

## 5. Ràng buộc

- Test đỏ trước, sửa nhỏ nhất; không hạ sàn coverage, không nâng trần token, không regenerate golden để qua test.
- Test chỉ dùng repo, home và DB tạm; không đọc kho session thật của người dùng.
- Không ghi dữ liệu transcript, tên repo khác hay đường dẫn tuyệt đối vào mã, test hoặc tài liệu.
