# PRD: Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Cả bốn lần agent tạo task đều sinh thêm một `check-suite` trùng lệnh đã khai báo, có lần chặn finish (F6). Cờ `projectFactsStale` bật lại sau mọi commit nên bị bỏ qua (F7). `harnix epic` hỏng khi đứng ở thư mục con (F8), dự án `unittest` nhận lệnh `pytest` (F9), và vài đầu ra còn thô (F10, F11).

Bằng chứng đầy đủ: `research.md` của epic `20261225-073813-v3-real-run-fixes`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - bỏ check mặc định khi đã khai báo check tương đương
  - facts stale theo nội dung
  - `epic`, `update`, `verify-plan --path`, pipe đóng sớm
  - nhận diện `unittest`
  - luật Route cho phép làm trực tiếp thay đổi nhỏ, rõ ràng
- **Out-of-Scope (Non-Goals)**:
  - Không nới suite gate hay ready gate
  - Không đổi lệnh `pytest` khi dự án có dấu hiệu dùng pytest
  - Không cho `--set-paths` nhận đối số trần

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `workflow --init` không thêm `check-suite` khi một check đã khai báo có lệnh tương đương, cùng `cwd`, phủ mọi tiêu chí và `inputs` thỏa suite gate; thiếu một điều kiện thì vẫn thêm
- **ac-2**: `projectFactsStale` là true chỉ khi nội dung facts dựng lại khác file hiện có; commit không đổi stack hay lệnh thì là false
- **ac-3**: `harnix epic` cho cùng kết quả từ gốc và từ thư mục con; `epic` và `update` ngoài project báo cần khởi tạo, không in ENOENT
- **ac-4**: Dự án Python có test import `unittest` và không có dấu hiệu pytest nhận lệnh `python -m unittest`; các dự án khác giữ `pytest`
- **ac-5**: `verify-plan --path` không khớp package nào thì có cảnh báo trong `warnings`
- **ac-6**: Bên đọc đóng pipe sớm thì `harnix` thoát không in stack trace
- **ac-7**: Phiên bản là 3.1.0, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh
- **ac-9**: Luật Route cho phép làm trực tiếp, không cần task và không cần người dùng nhắc, một thay đổi nhỏ và rõ ràng: một hành vi, tối đa ba file kể cả test, không đổi dữ liệu lưu, schema, hợp đồng công khai hay bảo mật; vẫn viết test trước, chạy test và nói rõ không tạo task; mọi bản sinh ra cho các nền tảng, AGENTS.md và tài liệu cùng nghĩa, trong ngân sách token
- **ac-10**: Khối luật luôn được nạp nêu rõ: đổi dữ liệu đang lưu, schema, API công khai hoặc bảo mật luôn là task Full, dừng ở ready chờ người dùng duyệt trước khi sửa mã; câu chữ này cùng nghĩa ở mọi nền tảng và trong ngân sách token

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Giữ schema, enum và mã thoát đã đóng băng; giới hạn 300 dòng code mỗi file.
- Lỗi không in đường dẫn tuyệt đối, secret hay stack trace.
- Rủi ro chính: Bỏ check mặc định làm yếu suite gate. Dấu hiệu: một task tới được finish mà không có check nào chạy cả suite. Giảm thiểu: chỉ bỏ khi check đã khai báo thỏa chính hàm của gate. Dừng: nếu phải nới gate để test xanh thì quay lại planning.
