# PRD: doctor thấy hết dữ liệu hỏng và chỉ đúng chỗ sửa

## 1. Bối cảnh

Đợt chạy thật ngày 27/12 dựng dữ liệu hỏng và thấy các lệnh nói khác nhau:

- `epic.json` bị cụt: `doctor` im lặng, `epic` chỉ có một dòng trên stderr.
- `task.json` có `id` khác tên thư mục: `doctor` chỉ tới một thư mục không tồn tại.
- Task hỏng trong kho: `leftovers` nói `partial`, `doctor` nói ok.
- `config.yaml` hỏng: `status` từ chối, còn `epic` và `leftovers` vẫn trả dữ liệu; lỗi không nói dòng nào.
- `resume` gộp ba loại lỗi vào một câu "unavailable or invalid".

## 2. Phạm vi

Làm: sáu tiêu chí dưới đây, chỉ đọc và báo.

Không làm:

- `doctor --fix` không tự sửa hay xóa record hỏng.
- Không đổi schema của task, epic hay kho.
- Không thêm lệnh mới.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: harnix doctor báo mức warning cho mỗi epic.json không đọc được, kể cả trong kho, kèm đường dẫn thật và lý do ngắn
- **ac-2**: harnix doctor báo mức warning cho mỗi task có epicId không trỏ tới epic nào
- **ac-3**: Khi id trong task.json khác tên thư mục, doctor nêu đúng việc đó, và mọi phát hiện về task đó dùng đường dẫn thư mục có thật
- **ac-4**: harnix doctor báo mức warning cho task trong kho không đọc được, nên doctor không còn trả ok khi leftovers trả partial vì lý do này
- **ac-5**: Lỗi config.yaml hỏng nêu số dòng và cách sửa; harnix epic và harnix leftovers từ chối với exit 2 như harnix status
- **ac-6**: harnix resume phân biệt task không tồn tại, task.json hỏng và id lệch, mỗi loại có gợi ý riêng

## 4. Ràng buộc và giả định

- Mã phát hiện mới ra ở mức `warning` trước, có trong `DOCTOR_FINDING_CODES` kèm fixture sinh ra nó. `warning` làm `doctor` exit 1.
- Đã kiểm (`validated`) trên 461 task và 63 epic của repo này: 0 epicId mồ côi, 0 task lệch id.
- Đã kiểm: kho của repo này có 2 task cũ không đọc được, nên `doctor` ở đây sẽ báo 2 dòng cảnh báo mới. Đó là kết quả đúng, không phải lỗi mới.
- Thông điệp không in đường dẫn tuyệt đối hay nội dung file.
