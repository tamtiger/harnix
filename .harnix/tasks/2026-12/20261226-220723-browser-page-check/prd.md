# PRD: Tool kiểm trang web ở nhiều cỡ màn hình

## 1. Bối cảnh và vấn đề

Trong audit 15 ngày, nhiều lần agent báo xong vì test xanh nhưng người dùng mở lên thấy giao diện sai; một phiên phải viết khoảng 25 script chỉ để chụp và dò trang. `harnix tool browser shot` hiện chỉ chụp một cỡ 1600x900 và không trả lỗi trang. Repo google-gemini/demolab có script chụp nhiều cỡ và tự báo lỗi trong một lượt; ý tưởng đó hợp với `browser`.

Bằng chứng: `research.md` và `research-demolab.md` của epic.

## 2. Phạm vi

- **Làm:** các tiêu chí ở mục 3.
- **Không làm:**
  - Không đo tương phản màu, không so ảnh với bản gốc
  - Không cài Playwright; thiếu thì nêu cách cài như hiện nay
  - Không thêm quy tắc theo gu thẩm mỹ (màu, số cỡ chữ, kiểu bố cục)

## 3. Tiêu chí nghiệm thu

- **ac-1**: `harnix tool browser check <URL> --out <thư mục>` mở trang ở ba cỡ (1440x900, 1366x768, 390x844), lưu một ảnh mỗi cỡ và trả một JSON kết quả theo từng cỡ
- **ac-2**: Trang có lỗi JavaScript, response từ 400 trở lên, ảnh hỏng đang hiển thị hoặc tràn ngang thì `check` thoát 1 và nêu cỡ màn hình cùng phần tử hoặc địa chỉ gây lỗi
- **ac-3**: Trang không có lỗi nào ở trên thì thoát 0; ảnh ẩn, ảnh chưa cuộn tới có tải trễ và vùng cuộn ngang có chủ ý không bị báo
- **ac-4**: `--viewport <rộng>x<cao>` lặp lại được để thay ba cỡ mặc định; giá trị sai bị từ chối kèm ví dụ dùng được
- **ac-5**: `--until <bộ chọn CSS>` chờ phần tử hiện ra thay cho thời gian cố định; quá giờ thì thoát 1 và vẫn lưu ảnh lúc quá giờ
- **ac-6**: Bốn lệnh `login`, `text`, `shot`, `eval` cho kết quả như bản trước; thư mục ảnh ngoài thư mục làm việc bị từ chối
- **ac-7**: Guide UI và reference `web` nêu `browser check` cùng các quy tắc đo được: chữ chính vẫn thấy khi hiệu ứng chưa chạy, trang công cụ mở thẳng vào nội dung, transition nêu rõ thuộc tính
- **ac-8**: `browser check` từ bản build chạy thật trên một trang lỗi và một trang sạch cho kết quả đúng ở cả ba cỡ

## 4. Quyết định và rủi ro

- **d-extend-browser**: Thêm lệnh con `check` vào `browser` thay vì tool mới. Lý do: Dùng lại phần mở trình duyệt, phiên đăng nhập và che dữ liệu; danh mục tool không dài thêm.
- **d-no-contrast**: Chưa đo độ tương phản trên ảnh chụp. Lý do: Cách của demolab cần thư viện `sharp` và ngưỡng chưa được kiểm ở dự án thường; axe-core đã lo nền một màu.
- **d-rewrite**: Viết lại ý tưởng, không chép mã hay văn bản của demolab. Lý do: Nguồn dùng Apache-2.0; ghi nguồn trong tài liệu upstream.
- **r-false-overflow** (medium): Báo nhầm tràn ngang ở bảng hoặc băng chuyền cuộn ngang. Dấu hiệu: fixture trang sạch bị báo. Giảm thiểu: chỉ xét tràn của cả trang. Dừng: nếu vẫn báo nhầm thì hạ thành cảnh báo.
