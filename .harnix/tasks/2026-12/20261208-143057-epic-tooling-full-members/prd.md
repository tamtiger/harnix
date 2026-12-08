# PRD: Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Sửa các lỗi công cụ khiến epic toàn member Lite: thêm --init-epic --mode, --set-mode và cảnh báo gộp đúng lúc, đúng đối tượng

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `harnix workflow --init-epic ... --mode full` tạo mọi member ở chế độ Full (member đầu có sẵn `prd.md` và `plan.md` mẫu); không có cờ thì vẫn là Lite như hiện nay; giá trị khác `lite` hoặc `full` bị từ chối kèm hint nêu hai giá trị hợp lệ.
- **ac-2**: Cờ mới `harnix workflow --set-mode <lite|full> [--task <id>]` đổi chế độ của task còn ở `planning` mà không phải tạo lại task hay chuyển pointer; đổi Lite sang Full không làm mất tiêu chí, check, quyết định hay rủi ro; task đã qua planning bị từ chối kèm hint dùng replan; id sai liệt kê id hợp lệ.
- **ac-3**: Khi tạo epic (kể cả `--dry-run`) với từ 3 member trở lên mà mọi member là Lite, `--init-epic` in một `notice:` nêu cách chọn Full (`--mode full` hoặc `--set-mode full`) và cách gộp member cùng module; cảnh báo gộp (`epicMergeAdvisories`) cũng chạy ngay lúc tạo chứ không chỉ ở `ready/ready`; cảnh báo chỉ tính member Lite và bỏ qua check dùng chung bắt buộc của mọi task (`check-suite`, phạm vi full), nên epic toàn member Full không còn bị nhắc gộp sai; không đổi kết quả, exit code hay bản ghi.
- **ac-4**: Logic mới nằm trong module riêng, `init-epic.ts` và các file wiring không vượt trần 300 dòng và độ phức tạp 20; bảng action, `--schema`, test hợp đồng CLI và golden snapshot chỉ thêm đúng chuỗi mới; `src/templates/harnix/workflow.md` (cookbook) và reference `harnix-plan --reference epic` nêu `--mode full` và `--set-mode`, đã chạy `pnpm selfhost:sync`; AGENTS.md, PRD và workflow ghi các cờ mới; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
