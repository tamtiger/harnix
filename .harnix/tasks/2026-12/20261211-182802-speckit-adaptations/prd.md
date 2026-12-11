# PRD: Tiếp thu Spec Kit: clarify taxonomy, quy tắc slice và cổng go/stop trước khi lập kế hoạch

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Gộp ba cơ chế chọn lọc của github/spec-kit vào skill Harnix hiện có (grilling, plan-critique, harnix-research) dưới dạng prose trong ngân sách token, không thêm lệnh, bề mặt hay phụ thuộc mới.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Tiếp thu Spec Kit: clarify taxonomy, quy tắc slice và cổng go/stop trước khi lập kế hoạch
- **Out-of-Scope (Non-Goals)**:
  - Không thêm lệnh, cờ, advisory hay mã CLI; không thêm lại `analyze` (đã gỡ ở 2.0.0, `audit-ready` cũng vậy).
  - Không tiếp thu extensions, presets, bundles, catalogs, workflow overlays, integration ngoài 6 nền tảng, MCP hay đổi template.
  - Không đổi template `prd.md`, không bỏ test-first.

## Kết luận khảo sát github/spec-kit (adopt / adapt / reject)
- **Adapt (task này):** taxonomy ambiguity và ngân sách câu hỏi của `clarify`; quy tắc slice của `tasks`/`implement` (đường dẫn file, `[P]`, checkpoint); hợp đồng một chủ sở hữu và test âm; verdict go/clarify/stop của `assessment`.
- **Đã có từ trước:** PRD 4 khối, Execution Slices, status/resume; `analyze` đã làm thành `task-audit` rồi gỡ ở 2.0.0; constitution tương đương AGENTS.md, guides, `learned.md`; checklist "unit test cho yêu cầu" nằm trong `ready-review`; bugfix tách giai đoạn nằm trong `harnix-debug` (scope gate, root-cause gate).
- **Reject:** extensions/hooks, presets, bundles, catalogs, workflow overlays, 40+ integration (ranh giới AGENTS.md); test tùy chọn (trái quy tắc test-first); sub-agent làm việc cài đặt (trái quyết định 2026-12-01).
- **Hoãn (cần quyết định riêng):** converge append-only sau implement, chính sách lưu trữ spec, ngưỡng "spec of specs" (mâu thuẫn quy tắc epic từ 3 task).

## Assumptions
- `assumed`: `grilling.md`, `plan-critique.md` và `harnix-research/SKILL.md` còn dư trần token cho phần thêm; chưa đo từng file, slice 2 đến 4 phải đo trước khi viết, và nếu vượt thì rút gọn hoặc tách reference mới (kéo theo pointer và catalog).
- `assumed`: khảo sát subagent chỉ đọc 5.000 ký tự đầu của vài trang docs how-to; phần đuôi chưa đọc.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: grilling.md có bước quét mơ hồ theo taxonomy Clear/Partial/Missing, tối đa 5 câu hỏi, thứ tự ưu tiên phạm vi > bảo mật > UX > kỹ thuật, và quy tắc đoán mặc định kèm giả định ghi lại
- **ac-2**: plan-critique.md yêu cầu mỗi slice nêu đường dẫn file, một kiểm thử độc lập và checkpoint, chỉ đánh [P] khi khác file và không phụ thuộc, hợp đồng ngoài có một chủ sở hữu kèm test âm
- **ac-3**: harnix-research có verdict go, clarify hoặc stop cùng chi phí của việc không làm, và nghiên cứu phải phản biện ý tưởng
- **ac-4**: Các cổng pnpm test:gates và toàn bộ suite vẫn xanh, trần token không bị nâng

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
