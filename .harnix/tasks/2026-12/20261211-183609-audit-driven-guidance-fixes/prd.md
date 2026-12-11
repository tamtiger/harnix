# PRD: Sửa các điểm yếu từ audit: chặn cắt skill, đưa pre-ready-risk vào checklist, sửa mẫu số và thêm --correlate

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Giảm tỷ lệ skill bị cắt bằng pipe, đưa pre-ready-risk tới đúng điểm dùng, làm số đo trigger đúng mẫu số và cho phép audit so sánh session có và không nạp reference, mà không thêm lệnh public.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Sửa các điểm yếu từ audit: chặn cắt skill, đưa pre-ready-risk vào checklist, sửa mẫu số và thêm --correlate
- **Out-of-Scope (Non-Goals)**:
  - Không lưu dấu vết review vào TaskRecord và không thêm notice ở `--finish` (cần quyết định sản phẩm riêng).
  - Không đổi khối chỉ dẫn luôn nạp cho nền tảng không hook; không đổi `harnix-plan/SKILL.md`; không nâng trần token.

## Nguồn số liệu (audit Claude Code, 31 session từ 2026-11-25)
`truncatedLoads` 127/153; `pre-ready-risk` nạp đúng lúc 1/16; `reviewBeforeFinish` 6/17; `advisoryFollowed` 40/362; lỗi lệnh 144/1356, trong đó `flag-combination` 22, `other` 21, `init-arguments` 20.

## Assumptions
- `assumed`: lệnh `harnix skill ... | head` thật sự là nguyên nhân phần lớn lần cắt; chưa kiểm từng lần, đo lại `truncatedLoads` sau phát hành.
- `assumed`: một dòng trong `reviewChecklist` đủ để agent nạp `pre-ready-risk`; đo lại `triggers.pre-ready-risk` bằng mẫu số mới.
- `unknown`: cấu trúc thông điệp lỗi nằm trong `other`; slice 5 phải đọc mẫu thật trước khi đặt tên loại.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Hook PreToolUse của Claude in một dòng nhắc tĩnh, không chặn, khi lệnh Bash khớp harnix skill được nối qua pipe với head, tail hoặc sed, và im lặng với mọi lệnh khác
- **ac-2**: reviewChecklist của workflow --transition ready/ready --dry-run cho task Full có một dòng nhắc nạp pre-ready-risk trước khi đóng băng, và số mục checklist trong tài liệu khớp
- **ac-3**: Chỉ số triggers.pre-ready-risk của audit chỉ đếm lần ready --reviewed của task Full, và tài liệu AGENT_USAGE_AUDIT nêu mẫu số mới
- **ac-4**: node scripts/audit-agent-usage.mjs --correlate in, cho từng reference MUST, số session có và không nạp nó cùng tổng lỗi, replanSaves trên mỗi finish và repeatedReads của mỗi nhóm, chỉ gồm số đếm, không có đường dẫn hay nội dung
- **ac-5**: Lỗi loại other của audit được tách thành các loại đóng có tên, và loại other còn lại dưới 15% số lệnh lỗi trên fixture
- **ac-6**: pnpm test:gates và toàn bộ suite xanh, không nâng trần token, catalog audit khớp

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
