# PRD: Phục hồi trạng thái khi con trỏ hoặc config hỏng

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Khi `.harnix/tasks/.active` hỏng, trỏ tới task đã mất, hoặc `task.json` của task active không đọc được, mọi lệnh đều từ chối và chỉ người dùng về `harnix doctor`, nhưng `doctor --fix` không sửa. Agent bị cấm sửa tay file trạng thái nên không có lối ra (F3). Ngược lại, config hỏng thì `workflow` vẫn chạy và tạo task với múi giờ sai (F5).

Bằng chứng đầy đủ: `research.md` của epic `20261225-073813-v3-real-run-fixes`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `doctor --fix` xóa con trỏ hỏng
  - thông báo lỗi nêu đúng lệnh sửa
  - `workflow` từ chối config không hợp lệ
  - quy định rõ việc làm tiếp và reset khi check đã đỏ hai lần
- **Out-of-Scope (Non-Goals)**:
  - Không sửa, xóa hay đoán lại nội dung `task.json` hỏng
  - Không tự phục hồi trong `status`, `pause`, `resume` hay `--init`: vẫn fail closed cho tới khi có lệnh sửa tường minh
  - Không đổi hook `context` (vẫn im lặng khi lỗi)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Với `.active` không phải task ID, trỏ task không tồn tại, hoặc trỏ `task.json` hỏng, `harnix doctor --fix` xóa con trỏ và báo đã sửa; sau đó `harnix status` và `harnix workflow --init` thoát 0
- **ac-2**: `doctor --fix` giữ nguyên từng byte của `task.json` hỏng và vẫn báo task đó không hợp lệ; `doctor` không có `--fix` không ghi gì
- **ac-3**: Khi con trỏ hỏng, lỗi của `status`, `workflow --preflight`, `pause`, `resume` và `workflow --init` nêu `harnix doctor --fix`
- **ac-4**: Với `config.yaml` rỗng, bị cắt, không phải UTF-8 hoặc sai schema, mọi lệnh `workflow` thoát 2 với cùng lý do như `harnix status` và không tạo hay đổi file nào
- **ac-5**: Phiên bản là 3.1.0-dev.1, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh
- **ac-6**: Khi một check đã đỏ hai lần: preflight báo stop kèm hướng dẫn rằng chỉ khi yêu cầu mới nhất của người dùng nói làm tiếp thì được sửa và chạy lại một vòng, vẫn đỏ thì dừng và báo; khi inputs của check đã đổi, preflight không còn báo stop, khớp với --run-check
- **ac-7**: Hướng dẫn và thông báo của --reset-breaker nêu rõ chỉ dùng khi người dùng nói rõ là reset; câu làm tiếp không phải là cho phép reset

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Giữ schema, enum và mã thoát đã đóng băng; giới hạn 300 dòng code mỗi file.
- Lỗi không in đường dẫn tuyệt đối, secret hay stack trace.
- Rủi ro chính: Xóa nhầm con trỏ vừa được tiến trình khác ghi đúng. Dấu hiệu: test ghi song song mất task active. Giảm thiểu: giữ khóa workflow và đọc lại trước khi xóa. Dừng: nếu doctor không lấy được khóa thì không sửa.
