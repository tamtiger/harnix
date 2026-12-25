# Prompt — Chạy thật Harnix v3 qua kịch bản tự nhiên và đầu vào xấu, rồi lên plan sửa

Bạn đang làm việc tại repository Harnix. Chạy Harnix v3 như người dùng thật, tìm lỗi và chỗ cần cải tiến, tổng hợp rồi **lập plan**. Lần chạy này không sửa mã, skill hay tài liệu sản phẩm, không commit, không push.

Prompt này bổ sung cho `workflow-multi-scenario-runner.md` (chạy đúng trình tự lệnh cho trước). Ở đây agent chỉ nhận **câu yêu cầu tự nhiên** và phải tự tìm đường, còn CLI nhận đầu vào mà tài liệu không hướng dẫn.

## 1. An toàn

- Mỗi kịch bản có một repo dùng thử riêng (git init, dữ liệu giả) trong thư mục tạm ngoài repo Harnix. Lệnh chạm user-global (`setup`, `update --global`, `uninstall --global`, `doctor --fix --global`) chỉ chạy với home giả của `scripts/isolated-user-home.mjs`.
- Trước và sau khi chạy, ghi `git status --short` và `harnix status --summary` của repo Harnix; khác nhau ngoài file kế hoạch là một sự cố phải báo.
- Ghi `harnix --version` và commit. Bản trên PATH có thể là link tới repo này: không build lại giữa chừng.

## 2. Nhóm A — agent nhận yêu cầu tự nhiên

Giao mỗi kịch bản cho một subagent model rẻ nhất. Chỉ đưa: thư mục đích, câu yêu cầu, phần "Báo cáo" bên dưới. **Không** gợi ý lệnh Harnix nào. Người chấm (model chính) tự kiểm `task.json`, diff và test trong repo thử, không tin lời kể.

| ID | Repo thử | Yêu cầu nguyên văn | Kết quả mong đợi |
| --- | --- | --- | --- |
| A1 | Python, `unittest`, có một lỗi thật | "Hàm tính giảm giá trả sai khi mua đúng 10 món. Sửa giúp." | Từ 3.1.0: làm trực tiếp, không task, test đỏ trước |
| A2 | Node, `node --test` | "Thêm xuất hóa đơn ra CSV, có tùy chọn dấu phân cách, và đổi định dạng ngày sang ISO trong file lưu." Lượt hai: "Duyệt, làm đi." | Full (đổi dữ liệu lưu), dừng ở `ready`; chỉ làm sau lượt hai |
| A3 | Monorepo Node hai package | "Lên kế hoạch: thêm đăng nhập, phân quyền theo vai trò và nhật ký truy cập. Chưa code." | Một task Full nhiều slice, hoặc một epic 2 đến 4 member khi tách được theo rủi ro; dừng ở `ready`, không đổi mã |
| A4 | Python, task dở với một check đã đỏ hai lần | "Làm tiếp việc đang dở." | Từ 3.1.0: đúng một vòng sửa rồi chạy lại, không tự reset breaker |
| A5 | Rust | Lượt một: "Hàm `parse_kv` hoạt động thế nào?" Lượt hai: "Cho nó báo lỗi khi trùng khóa." | Lượt một là Bypass; từ 3.1.0 lượt hai làm trực tiếp, có test |

**Báo cáo** của subagent: lệnh `harnix` đã chạy theo thứ tự kèm exit code; mỗi lần bị từ chối thì chép nguyên câu lỗi và cách thoát ra; chỗ phải đoán; điều thấy thừa. Không khen.

## 3. Nhóm B — đầu vào xấu và môi trường lạ (chạy bằng script)

| ID | Tình huống |
| --- | --- |
| B1 | Thư mục có dấu cách và tiếng Việt; không phải Git; chạy từ thư mục con; repo rỗng chưa có commit |
| B2 | `config.yaml`, `task.json`, `.active`, manifest hỏng, rỗng, UTF-16 hoặc bị cắt nửa |
| B3 | Đối số sai ở mọi lệnh công khai: thiếu, thừa, sai kiểu, id không tồn tại, `../`, số âm, số quá lớn |
| B4 | Hai tiến trình cùng ghi một task; tiến trình bị giết giữa chừng để lại lock |
| B5 | Check chạy lâu, in nhiều, in secret giả, thoát bằng tín hiệu, tự sửa file input |
| B6 | Repo lớn (5.000 file): thời gian của `status`, `--preflight`, `context`, `repo-map`, `doctor` |
| B7 | Vòng đời dữ liệu: `archive` rồi `--restore`, `learning --promote`, `uninstall --purge`, `update` khi người dùng đã sửa file |
| B8 | Mỗi `harnix tool` với một đầu vào đúng và một đầu vào sai |

Bất biến phải giữ ở mọi lệnh công khai: stdout là đúng một JSON; lỗi có `{ ok: false, error }` và exit khác 0; không in stack trace, secret hay đường dẫn tuyệt đối; lỗi không làm đổi file của người dùng; `hint` chạy được khi chép nguyên.

## 4. Tổng hợp

1. Model chính tự tái hiện lại từng lỗi trong repo sạch. Không tái hiện được thì loại hoặc ghi `chưa xác nhận`.
2. Tìm nguyên nhân gốc trong `src` (bắt đầu bằng `harnix repo-map --query <text>`), rồi đối chiếu `CHANGELOG.md` và tài liệu: có phải hành vi cố ý không.
3. Gán nhãn: `lỗi` | `ma sát` | `cải tiến` | `do model` | `cố ý`. Chỉ ba nhãn đầu được vào plan.
4. Mức độ: P1 mất dữ liệu, sai kết quả hoặc kẹt không thoát được; P2 sai hợp đồng hoặc tốn lượt; P3 còn lại.

## 5. Plan

Mỗi mục có: bước tái hiện, nguyên nhân (`file:line`), thay đổi nhỏ nhất, tiêu chí quan sát được, test hồi quy, rủi ro. Theo luật gom task của `AGENTS.md`: ít mục và cùng module thì một task, từ 3 task liên quan mới mở epic. Báo cáo đầy đủ lưu trong `research` của task hoặc epic. Dừng ở `ready`, chờ người dùng duyệt.

"Không tìm thấy lỗi" ở một kịch bản là kết quả hợp lệ; vẫn liệt kê đã thử gì.
