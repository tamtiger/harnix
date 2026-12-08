# PRD: Learning: tín hiệu chất lượng và gợi ý từ lịch sử git

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Nâng chất lượng learning: trùng lặp, mâu thuẫn, nội dung suy ra được; gợi ý luật và skill từ lịch sử git

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Learning: tín hiệu chất lượng và gợi ý từ lịch sử git
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `harnix learning --promote <id>` (chưa có `--apply`) trả thêm trường `overlaps`: các khối đã promote trong `learned.md` có từ trùng từ 60% trở lên với ghi chú, kèm gợi ý chọn một trong Save, Improve, Absorb vào luật có sẵn hoặc Drop; `--apply` và định dạng khối giữ nguyên.
- **ac-2**: Capture bỏ ghi chú chỉ nêu vị trí hoặc liệt kê đường dẫn hay lệnh mà không có quy tắc (nội dung suy ra được từ mã hoặc repo-map); hàm lọc thuần có test cả tiếng Việt lẫn tiếng Anh và test chặn dương tính giả cho ghi chú quy tắc thật.
- **ac-3**: Mục learning có thêm trường tùy chọn `corroborations` (số task khác nhau), `contradictions` (số lần gặp ghi chú trái nghĩa theo quy tắc phủ định hiện có) và `lastObservedAt`; bản ghi cũ đọc như cũ; không có đường nào tự xoá hay tự promote.
- **ac-4**: `harnix doctor` báo finding mức info `learned-rule-contradicted` khi một luật đã promote có ghi chú trái nghĩa xuất hiện sau đó, nêu id luật; mã có trong `DOCTOR_FINDING_CODES` kèm fixture; im lặng khi không có mâu thuẫn.
- **ac-5**: `harnix learning --suggest-rules` chỉ đọc: quét tối đa 300 commit và 90 ngày bằng bộ chạy git được tiêm, tìm chuỗi revert hoặc fixup và vùng sửa lỗi dày; chỉ đề xuất luật có ít nhất 3 sự cố độc lập (chuỗi cùng ngày tính một), tối đa 5 bản nháp, mỗi bản là một câu mệnh lệnh không chứa SHA hay ngày, kèm số bằng chứng, và bỏ luật đã có trong `learned.md` hoặc guide.
- **ac-6**: Đầu ra `--suggest-rules` có thêm nhóm `coupling`: cặp file đổi cùng nhau trong ít nhất 3 commit nhưng thường nằm ở hai commit tách rời, dưới dạng bản nháp 'khi sửa X, kiểm tra Y' với đường dẫn tương đối, tối đa 5 cặp.
- **ac-7**: `harnix learning --suggest-tools` thêm gợi ý skill dự án khi có ít nhất 3 luật đã promote cùng phạm vi đường dẫn hoặc cùng bộ từ khóa, kèm danh sách `evolvedFrom` các id; chỉ in bản nháp, không ghi file.
- **ac-8**: Không có Git hoặc Git lỗi thì `--suggest-rules` trả danh sách rỗng kèm lý do thuộc từ vựng đóng; mỗi lần quét dưới 5 giây trên lịch sử lớn theo test hiệu năng; đầu ra luôn là một dòng JSON không chứa đường dẫn tuyệt đối; cờ không dùng chung với action khác như `--suggest-tools`; hợp lệ với test hợp đồng CLI và bảng action.
- **ac-9**: AGENTS.md, PRD, workflow và docs/AGENT_USAGE_AUDIT.md (nếu liên quan) mô tả các thay đổi learning trên; module mới giữ trần 300 dòng; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
