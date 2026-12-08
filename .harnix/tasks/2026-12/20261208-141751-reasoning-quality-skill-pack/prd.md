# PRD: Gói chất lượng review, debug và lập kế hoạch trong skill

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Gói chất lượng review, debug và lập kế hoạch trong skill

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Gói chất lượng review, debug và lập kế hoạch trong skill
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Reference `disclosure` của harnix-review có cổng 4 câu hỏi trước khi báo một finding (trích được dòng chính xác, mô tả được kịch bản lỗi cụ thể, đã đọc ngữ cảnh xung quanh, mức độ bảo vệ được), quy tắc finding HIGH hoặc CRITICAL phải có đoạn mã, kịch bản lỗi và lý do guard hiện có không chặn (không đủ thì hạ mức), quy tắc finding thiếu `file:line` bị loại, danh sách không báo (style, đặt tên, magic number), và nêu rõ không có finding là kết quả hợp lệ.
- **ac-2**: Reference mới `harnix skill harnix-review --reference anti-slop` có danh mục AI slop (cấu trúc, vi mô, quy trình) kèm công thức grep cho linter bị tắt và file đặt tên chung chung, quy tắc 'không nêu được chi phí cụ thể trong codebase này thì không báo', và hai lăng kính lỗi bị nuốt cùng comment sai hoặc cũ; SKILL.md có đúng một dòng trỏ tới nó và catalog đăng ký nó.
- **ac-3**: Các reference của harnix-review có: EXTRA và WARN khi đối chiếu spec (việc làm thừa được nêu cho người dùng, không tự gỡ), reviewer mới mỗi vòng không mang trí nhớ vòng trước với tiêu chí PASS hoặc FAIL khách quan, câu chống dễ dãi cho người kiểm chứng, và quy tắc gom mọi câu hỏi làm rõ trước khi sửa.
- **ac-4**: Reference mới `harnix skill harnix-debug --reference root-cause-gate` có cổng 6 mục (triệu chứng, cách tái hiện, kỳ vọng so với thực tế, nguyên nhân kèm `file:line`, vì sao bây giờ, phạm vi ảnh hưởng), chứng minh hồi quy bằng cách hoàn tác bản sửa rồi xem test fail, và quy tắc timeout là chưa xác minh chứ không phải pass; SKILL.md có đúng một dòng trỏ và catalog đăng ký.
- **ac-5**: `harnix-verify --reference evidence` có quy tắc cho con số đo (gắn nhãn measured, inferred hoặc guessed; kết luận inconclusive không bao giờ là pass), và `task-state` có dòng yêu cầu xác nhận lại mọi phê duyệt đang treo sau compaction hoặc resume, không được coi là đã duyệt.
- **ac-6**: Các reference của harnix-plan và harnix-implement có: phân loại 5 kết quả trước khi lập plan (gồm 'không đáng làm' và dừng trước khi tạo task), Done means là trạng thái quan sát được kể cả trạng thái dọn dẹp, danh sách điều kiện dừng đóng cho khối bàn giao tự động kèm 'không làm yếu test', gom điều kiện đầu vào không tự lấy được trong một lượt, bảng chọn phương án có điều kiện bỏ cuộc và dấu hiệu xem lại, fallback khi không tương tác (mặc định cho quyết định đảo ngược được, dừng khi liên quan bảo mật), quy tắc nêu số người gọi thay vì 'cập nhật mọi nơi gọi', và 'tìm trước rồi đọc theo cửa sổ'.
- **ac-7**: Scaffold `plan.md` của `harnix workflow --scaffold-docs` có mục `Patterns to Mirror` và `NOT Building`; tài liệu đã có nội dung riêng của người dùng vẫn không bị ghi đè khi thiếu `--force`.
- **ac-8**: Không trần token nào được nâng và `referenceExemptions` vẫn rỗng; mọi reference mới có đúng một dòng trỏ; `docs/UPSTREAM_MAPPING.md` và PRD ghi nguồn các reference mới; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
