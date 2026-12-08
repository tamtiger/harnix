# PRD: Advisory chuyển trạng thái và khởi tạo epic với member Full

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Thêm advisory cỡ diff, lý do bỏ qua và từ mơ hồ; sửa công cụ epic để tạo member Full (--mode, --set-mode, cảnh báo gộp lúc tạo)

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Advisory chuyển trạng thái và khởi tạo epic với member Full
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Khi chuyển `verifying/finishing` (kể cả `--dry-run`), nếu `git diff --numstat HEAD --ignore-all-space` cộng các file chưa theo dõi (bỏ `.harnix/`) vượt 400 dòng đổi, 8 file hoặc 200 dòng trong một file thì `advisories` có một dòng cảnh báo nêu số đo và ngưỡng; không đổi `valid`, exit code hay TaskRecord; im lặng khi không có Git.
- **ac-2**: Khi Git có mặt nhưng một lệnh đọc lỗi hoặc quá thời gian, advisory liên quan không biến mất âm thầm: `advisories` có một dòng nêu lý do thuộc từ vựng đóng (`git-timeout`, `git-failed`); khi không có Git thì vẫn im lặng.
- **ac-3**: Khi vào `ready/ready` (kể cả `--dry-run`), tiêu chí chứa từ mơ hồ mà không kèm lệnh, con số hay đường dẫn (ví dụ 'tốt hơn', 'sạch hơn', 'better', 'cleaner') nhận một advisory trỏ tới quy tắc Done means; đây chỉ là gợi ý không chặn và không gắn cờ tiêu chí đã có lệnh, số hay đường dẫn cụ thể.
- **ac-7**: Mỗi advisory mới nằm trong module riêng, `transition-advisories.ts` không vượt trần 300 dòng và độ phức tạp 20; test hợp đồng CLI và golden snapshot chỉ thêm đúng chuỗi mới; `src/templates/harnix/workflow.md` nêu các advisory mới, đã chạy `pnpm selfhost:sync`; AGENTS.md, PRD và workflow ghi các advisory mới; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
