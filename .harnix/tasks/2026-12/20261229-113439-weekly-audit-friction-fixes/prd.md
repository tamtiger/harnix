# PRD: Sửa harnix tool trên PowerShell và ma sát từ audit tuần

## Bối cảnh
Audit 7 ngày (research/audit-week.md) ra các vấn đề; task này sửa hai vấn đề đã tái hiện trên 3.3.8 và sửa được trong Harnix.

## Phạm vi
- ac-1 (P1), ac-3 (P2), ac-4 đến ac-8 (bổ sung sau khi mổ xẻ lỗi lệnh). Phát hành patch 3.3.9.

## Ngoài phạm vi
- Đổi gate review, baseline, commit; chuẩn hóa `--relevant-path`; sửa khối luôn nạp; notice của chuỗi `--follow-up` (đã bỏ: task cũ không gom vào epic được).

## Tiêu chí nghiệm thu
- **ac-1**: `run-summary`, `with-server`, `prove-test` chạy đúng lệnh con, kể cả cờ của lệnh con, khi shim PowerShell đã bỏ `--`: token đầu tiên không bắt đầu bằng `--` và không phải giá trị của một tuỳ chọn là đầu lệnh con, mọi token sau đó thuộc lệnh con. `find-polluter` có `<file...>` đứng trước lệnh nên không đoán được: báo lỗi kèm cách gõ `'--'`. Có `--` thì hành vi không đổi.
- **ac-3**: `repo-map --workspace --refs <symbol>` trả kết quả của mọi project con, theo khuôn `{ scope: "workspace", members, results }` của query workspace; mỗi phần tử `results` có thêm `project` bằng `members[].name`, tổng số tôn trọng `--limit`. Project chưa có index hiện trong `members` với `status` `missing` như query. Không có `--workspace` thì đầu ra giữ nguyên.

- **ac-4**: --init báo notice khi check suite vừa khai sẽ bị gate ready từ chối (inputs không phủ cả source và test, hoặc command không phải lệnh test của dự án); không chặn lệnh.
- **ac-5**: harnix workflow --criterion <ids> --waive --reason <lý do> đánh dấu miễn tiêu chí mà không phải viết JSON; thiếu --reason thì bị từ chối.
- **ac-6**: harnix workflow --tick trên task Lite không có plan.md thoát 0 kèm notice không có gì để tick; task Full thiếu plan.md vẫn báo lỗi.
- **ac-7**: Chuyển lại ready/ready từ checkpoint replan không in lại notice Undo, Conditions, Premortem; lần ready đầu vẫn in.
- **ac-8**: Script audit không đếm test đỏ của run-summary, finding của precommit hay doctor là lỗi lệnh Harnix; phong bì ok false có error vẫn được đếm.

- **ac-9**: Gợi ý sửa input của gate ready và finish đưa ra lệnh chạy được (lặp --input cho từng glob) thay cho --input src/**+test/** không khớp file nào.

- **ac-10**: repo-map --cached trả invalid thì hint nói rõ cache do phiên bản extractor cũ tạo hay bị hỏng, kèm lệnh refresh.
- **ac-11**: repo-map --query không có kết quả thì hint nói repo-map chỉ index đường dẫn và tên symbol, không index chuỗi hay comment, nên dùng tìm chữ.
- **ac-12**: Lời nhắc PreToolUse và PostToolUse không đề xuất --refs cho từ khoá ngôn ngữ hay nhãn ghi chú viết hoa, ví dụ namespace, public, NOTE.
- **ac-13**: doctor gộp các global-managed-missing của một root không còn file nào thành một finding cho root đó, vẫn là warning và vẫn chỉ cách sửa.

## Giả định
- validated: shim `.ps1` của pnpm bỏ `--` (đã tái hiện; `cmd /c` và `'--'` chạy được).
- validated: `workflow --run-check` đã xử lý trường hợp này bằng passThroughOptions, không cần sửa.
- validated: `WorkspaceQueryResult` đã có `members[].status` và `results`.
- assumed: hàm refs hiện có chạy được cho từng member mà không cần đổi index; nếu không, ac-3 phải quay lại lập kế hoạch.

## Architectural & Safety Constraints
- Giữ hướng phụ thuộc `commands -> core`; chỉ đọc trong thư mục member đã kiểm đường dẫn; không chạy shell.

## Public contract
ac-1 nới đầu vào, ac-3 và ac-5 thêm cờ hoặc tổ hợp cờ mới, ac-6 đổi một lỗi thành thành công; không đổi đầu ra hiện có và không đổi schema dữ liệu lưu (ac-5 ghi status waived và waiverReason đã có).

## Hoàn tác, điều kiện, premortem
- Hoàn tác: một lần revert; không đổi dữ liệu lưu.
- Điều kiện: chỉ pnpm shim `.ps1` làm mất `--`; yếu nhất là giả định refs chạy được cho từng member (kiểm bằng test đỏ của check-refs trước khi sửa).
- Premortem: ac-1 tách nhầm cờ của harnix vào lệnh con; dấu hiệu sớm là test `--tail 5 <cmd> --tail 9` đỏ; khi đó dừng và lập lại kế hoạch.
