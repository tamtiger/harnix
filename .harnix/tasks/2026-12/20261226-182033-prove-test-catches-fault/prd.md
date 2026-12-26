# PRD: Tool chứng minh test bắt được lỗi trên bản sao cô lập

## 1. Bối cảnh và vấn đề

Agent thường phải chứng minh test bắt được lỗi: tạm gỡ bản sửa hoặc cố ý làm sai mã, chạy test, rồi khôi phục. Sau khi xem đoạn lệnh của từng phiên, còn 19 phiên ở 6 repo làm việc này bằng `cp`, `sed -i`, `git stash` hoặc script riêng; tất cả là Claude Code. Rủi ro là thật: có lần script chết giữa chừng và mã còn kẹt trong stash; ở một repo, năm phiên tự viết hoặc dùng lại script riêng để làm việc đó.

Bằng chứng và cách đếm: `research.md` của epic.

## 2. Phạm vi

- **Làm:** các tiêu chí ở mục 3.
- **Không làm:**
  - Không sửa file nào của cây làm việc, không dùng `git stash`, `git worktree` hay checkout
  - Không tự sinh đột biến: người gọi nêu chỗ đổi
  - Không cài phụ thuộc trong bản sao
  - Không dùng làm cổng bắt buộc của workflow

## 3. Tiêu chí nghiệm thu

- **ac-1**: `harnix tool prove-test --revert <file> -- <lệnh test>` chạy lệnh trên bản sao mà `<file>` ở nội dung của HEAD, và trả `caught: true` khi test đỏ, `caught: false` khi test vẫn xanh
- **ac-2**: `--swap <file JSON>` áp từng cặp tìm và thay lên bản sao, mỗi đột biến chạy riêng và có kết quả riêng; chuỗi tìm không xuất hiện đúng một lần thì báo lỗi và không chạy
- **ac-3**: Lệnh test được chạy trên bản sao chưa đổi trước; nếu đã đỏ thì tool báo `baseline-red` và không kết luận gì
- **ac-4**: Sau khi chạy xong, lỗi, quá giờ hoặc bị ngắt, `git status` và nội dung mọi file của cây làm việc giống hệt trước khi chạy
- **ac-5**: Bản sao nằm dưới `.harnix/tmp/`, được xóa khi xong; bản sao sót lại do bị ngắt được dọn ở lần chạy sau
- **ac-6**: Thư mục phụ thuộc bị git bỏ qua chỉ được nối vào bản sao khi người gọi nêu `--link <thư mục>`; việc xóa bản sao không xóa nội dung thư mục đó
- **ac-7**: Đường dẫn ra ngoài thư mục làm việc, qua symlink hoặc junction, bị từ chối

## 4. Quyết định và rủi ro

- **d-isolated-copy**: Chạy trên bản sao dưới `.harnix/tmp/`, không sửa tại chỗ. Lý do: Sửa tại chỗ nhanh hơn nhưng mất điện hoặc bị ngắt có thể để lại mã sai trong cây của người dùng.
- **d-boundary**: Nới ranh giới kho tool: thêm một tool được ghi, chỉ dưới `.harnix/tmp/`. Lý do: AGENTS.md hiện chỉ cho `knowledge` ghi cache; việc duyệt epic là quyết định của người dùng cho điểm này.
- **trace-door**: Cửa hai chiều: gỡ tool là trở về như cũ. Lý do: Không đổi dữ liệu lưu, schema hay hành vi của tool đang có.
- **r-copy-cost** (medium): Bản sao của dự án lớn (Rust, monorepo) chậm vì phải build lại. Dấu hiệu: lần chạy thử trên repo Rust tạm lâu hơn 3 lần chạy tại chỗ. Giảm thiểu: `--link` cho thư mục phụ thuộc và chuyển biến môi trường build. Dừng: nếu vẫn chậm hơn 3 lần thì báo người dùng trước khi phát hành.
- **r-link-delete** (high): Xóa bản sao đi theo junction và xóa phụ thuộc thật. Dấu hiệu: test ac-6 đỏ. Giảm thiểu: gỡ liên kết trước khi xóa. Dừng: không phát hành nếu ac-6 chưa xanh trên Windows.

## 5. Ràng buộc

- Test đỏ trước, sửa nhỏ nhất; không hạ sàn coverage, không nâng trần token, không regenerate golden để qua test.
- Test chỉ dùng repo, home và DB tạm; không đọc kho session thật của người dùng.
- Không ghi dữ liệu transcript, tên repo khác hay đường dẫn tuyệt đối vào mã, test hoặc tài liệu.
