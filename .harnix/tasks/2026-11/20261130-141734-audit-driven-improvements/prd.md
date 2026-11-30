# PRD: Cải tiến Harnix từ số liệu audit agent

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Biến số liệu của lần chạy audit đầu thành các cải tiến nhỏ, có kiểm chứng: hint cho tổ hợp cờ hay sai, nhắc hướng dẫn agent lỗi thời, và điều chỉnh hướng dẫn điều hướng mã.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Cải tiến Harnix từ số liệu audit agent
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Danh sách cải tiến được chốt từ lần chạy audit đầu theo bảng quy tắc ở docs/AGENT_USAGE_AUDIT.md; mỗi mục ghi số liệu nguồn (số đếm, không đường dẫn) và loại cần duyệt.
- **ac-2**: Mỗi tổ hợp cờ gây lỗi lặp từ ba lần trở lên (ví dụ --brief với --tick, --body với --format compact) có hint nêu cách dùng đúng hoặc được cho phép nếu hợp lý, kèm test hồi quy.
- **ac-3**: harnix doctor có finding mới mức warning khi một agent mang hướng dẫn hoặc skill lỗi thời so với CLI hiện tại, có mã trong DOCTOR_FINDING_CODES và một fixture sinh ra nó.
- **ac-4**: Tài liệu, AGENTS.md, README và CHANGELOG đồng bộ; phiên bản gói 2.41.2; trần token không được nâng.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
