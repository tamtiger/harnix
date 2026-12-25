# PRD: Precommit, check và tool không báo xanh giả, không treo

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
`harnix tool precommit` là bước quét secret trước khi commit nhưng báo sạch cho file nó chưa đọc: chạy từ thư mục con, tên file có dấu, file không tồn tại, file quá lớn (F1, F2). Check hoặc tool chạy chương trình đọc stdin thì treo tới hết trần 30 phút hoặc 5 phút (F4).

Bằng chứng đầy đủ: `research.md` của epic `20261225-073813-v3-real-run-fixes`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `precommit` đọc đúng file đã stage và nói rõ file nào chưa đọc
  - tiến trình con của check và tool nhận stdin đã đóng
  - tool từ chối đối số thừa
- **Out-of-Scope (Non-Goals)**:
  - Không thêm rule secret mới
  - Không giải mã UTF-16: chỉ báo là chưa đọc
  - Không đổi trần thời gian

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `harnix tool precommit` không đối số tìm thấy secret đã stage khi chạy từ gốc, từ thư mục con, và với tên file có dấu, dấu cách hoặc dấu nháy
- **ac-2**: Đường dẫn tường minh không tồn tại hoặc là thư mục làm `precommit` thoát 2 và nêu tên đường dẫn
- **ac-3**: File nhị phân, quá lớn hoặc vượt trần 500 file được liệt kê trong `skipped` kèm lý do và không tính vào `files`; bỏ qua vì quá lớn hoặc vượt trần làm `ok` là false
- **ac-4**: Check và tool chạy chương trình đọc stdin tới hết thì chương trình nhận EOF ngay và kết thúc trong 5 giây
- **ac-5**: Tool nhận đối số thừa thì thoát 2 và nêu đối số đó
- **ac-6**: Phiên bản là 3.1.0-dev.2, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Giữ schema, enum và mã thoát đã đóng băng; giới hạn 300 dòng code mỗi file.
- Lỗi không in đường dẫn tuyệt đối, secret hay stack trace.
- Rủi ro chính: Một công cụ hiện dựa vào stdin mở sẽ đổi hành vi. Dấu hiệu: test with-server hoặc browser đỏ. Giảm thiểu: chạy đủ test của tool. Dừng: nếu có tool cần stdin thì cho tool đó khai báo riêng, không bỏ mặc định đóng.
