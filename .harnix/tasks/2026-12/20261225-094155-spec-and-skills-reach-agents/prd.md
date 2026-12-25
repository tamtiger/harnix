# PRD: Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Hook chỉ đưa guide và luật đã duyệt cho agent khi đã có task active trước câu hỏi. Người dùng muốn việc nhỏ làm thẳng, nên spec không tới agent ở loại việc hay làm nhất. Luật đã duyệt lại mang nhãn chưa duyệt, gợi ý skill hầu như không hiện ra, và một ngõ cụt ở planning làm task không đóng được. Bằng chứng: mục Lần chạy thứ ba trong `research.md` của epic.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - hook chỉ đường tới spec khi không có task
  - nhãn đúng cho luật đã duyệt
  - gợi ý skill lúc tạo task, hiểu tiếng Việt
  - sửa ngõ cụt khi chạy check ở planning
- **Out-of-Scope (Non-Goals)**:
  - Không ép việc nhỏ phải tạo task
  - Không chép nội dung guide vào khối luôn nạp
  - Không thêm skill hay reference mới
  - Không xóa reference ít dùng trong đợt này: chỉ ghi danh sách vào báo cáo

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Trong project đã khởi tạo mà không có task active, hook context nêu các guide đang có, tên skill dự án và luật đã duyệt trong learned.md, trong tối đa 600 ký tự và chỉ gửi một lần mỗi phiên; project không có các file đó thì không thêm gì
- **ac-2**: Khi có task active, hook context nêu thêm skill dự án; các phần đang có giữ nguyên
- **ac-3**: Luật được duyệt bằng harnix learning --promote --apply ghi vào learned.md với nhãn đã duyệt, không còn chữ Proposed hay CANDIDATE; learned.md cũ vẫn đọc, gỡ và kiểm trùng được mà không phải sửa tay
- **ac-4**: harnix workflow --init in các skill kỹ thuật phù hợp với title và goal vừa tạo, bằng cùng bộ từ khóa với harnix skill --suggest và preflight
- **ac-5**: Với bộ 12 câu tiếng Việt và 6 câu tiếng Anh của lần chạy thứ 3, skill đúng đứng đầu ở ít nhất 16 câu, và câu không liên quan không gợi ý skill nào
- **ac-6**: Task ở planning đã có bằng chứng của một check vẫn thêm được tiêu chí và check còn thiếu để qua cổng ready; check đã pass và tiêu chí của nó không sửa được
- **ac-7**: harnix tool run-summary không coi dòng tổng kết có số lỗi bằng 0 là dòng lỗi
- **ac-8**: Phiên bản là 3.1.0-dev.3, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Hook không ghi repo, không mạng, không tiến trình con; nội dung từ repo luôn nằm trong khung không tin cậy.
- Giữ schema TaskRecord, mã thoát và ngân sách token.
