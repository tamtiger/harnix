# Đối chiếu hai bản hợp đồng trong `docs/IMPLEMENTATION_PLAN.md`

Bản A là dòng 3–451, bản B là dòng 452–894 của file trước khi gộp. Tách hai bản thành câu rồi so: A có 595 câu, B có 598 câu, 21 câu chỉ có ở A và 24 câu chỉ có ở B. Bản gộp giữ A, chèn mục (8), (9) và các đoạn bổ sung của B vào 4.11, mỗi mục đánh số thành một dòng. Phép so tự động sau khi gộp báo đúng ba câu của B không còn nguyên văn, là ba dòng đầu của bảng.

| Câu | Có ở | Xử lý | Chỗ trong mã chứng minh |
| --- | --- | --- | --- |
| "Không có `--file`: file tạm trong repo làm bẩn digest" | B | Bỏ | `src/commands/workflow-command.ts` khai báo `--file <path>` |
| Các con số trần token (skill 2000, khối luôn nạp 1500, ...) | B | Bỏ số, giữ câu trỏ tới file | `src/templates/harnix/token-budgets.json` (khối luôn nạp nay là 1540) |
| "Bổ sung 2.21.1–2.22.1:" | B | Bỏ, chỉ là mốc phiên bản; nội dung sau nó được giữ | không cần |
| "không có `--brief` output giữ nguyên" | A và B | Sửa: output gọn là mặc định, `--full` in cả TaskRecord | `presentTask` trong `src/commands/workflow-handler-utils.ts` |
| "`--finish` không `--brief` giữ nguyên output TaskRecord" | B | Sửa như trên | `finish` trong `src/commands/workflow-handlers.ts` |
| `precedence-unknown` là trạng thái thận trọng của doctor | mục sau 4.11 | Sửa: không nền tảng nào còn báo giá trị này, enum giữ nguyên | `src/core/platform/records.ts`, `src/core/doctor/global-types.ts` |
| Số lệnh public là mười tám | mục sau 4.11 | Sửa thành mười chín | `createProgram()` trong `src/cli-program.ts` |
| Lối ra khỏi circuit breaker chỉ là `--replace-check` | A và B | Sửa: thêm input mới và `--reset-breaker` | `src/core/workflow/retry-guard.ts` |
| `outputTail` tối đa 2000 ký tự | A và B | Sửa: 800 ký tự tóm tắt hoặc 600 ký tự cuối, chỉ khi lỗi | `src/core/workflow/check-output.ts` |
| Chỉnh nghĩa vụ xong thì chuyển `ready/ready` | A và B | Sửa: giữ `replan`, riêng `verifying` tự quay lại | `src/core/workflow/plan-edit.ts` |
| Danh sách lệnh nhận `--task` | A | Sửa cho đủ | `src/commands/workflow-flag-owners.ts` |

Không field, enum hay transition nào đổi. Không có chỗ mâu thuẫn nào mà mã không phân xử được.
