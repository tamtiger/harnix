# PRD: Lệnh kiểm tra không báo ổn khi có lỗi hoặc chưa kiểm hết

## 1. Bối cảnh

Đợt chạy thật ngày 27/12 (`.harnix/tmp/review/20261227/report.md`) cho thấy vài lệnh nói "ổn" khi không phải vậy:

- `workflow --run-checks ... --finish` có check đỏ, task chưa xong, nhưng exit 0.
- `precommit` để lọt `DB_PASSWORD=...`, `password: ...`, `AWS_SECRET_ACCESS_KEY=...` và gói git trong `package-lock.json`.
- `run-summary` chỉ giữ 16 KB cuối nên mất dòng lỗi ở đầu log; `text-check` trả ok cho file không tồn tại.
- Task Full bị xóa hết checklist vẫn hoàn tất.
- `status` bảo tiếp tục làm khi task đang chờ lập lại kế hoạch.

## 2. Phạm vi

Làm: sáu tiêu chí dưới đây. Chỉ exit code, vài trường output thêm mới và một điều kiện ở cổng thay đổi.

Không làm:

- Không đổi `TaskRecord`, tên trường JSON hiện có hay thứ tự các bước.
- Không cố nhận ra check vô nghĩa như `echo ok`; việc đó thuộc về người duyệt plan.
- Không quét secret bằng độ ngẫu nhiên của chuỗi.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Khi có check bắt buộc đỏ, workflow --run-check, --run-checks và lệnh kết thúc gộp trả exit 1 và vẫn in JSON như cũ; check đỏ mà người dùng đã cho phép bằng baseline không làm exit 1
- **ac-2**: harnix tool precommit báo secret viết không có dấu nháy trong .env, YAML và lệnh export, trả exit 1, không in giá trị, và không báo nhầm dòng nào trên các file mã, test và tài liệu của repo này
- **ac-3**: harnix tool precommit báo gói lấy từ ngoài registry trong package-lock.json và yarn.lock như đang làm với pnpm-lock.yaml
- **ac-4**: run-summary tìm được dòng lỗi nằm ở đầu log dưới 4 MiB và nêu outputCut khi log dài hơn; text-check báo lỗi khi file không có hoặc là thư mục, và không trả ok khi có file văn bản không đọc được
- **ac-5**: Task Full có plan.md không còn mục checklist nào bị từ chối khi vào verifying và khi finish, kèm cách sửa
- **ac-6**: harnix status chỉ về bước lập kế hoạch khi task đang ở checkpoint replan, giống nextStage của preflight

## 4. Ràng buộc và giả định

- JSON trên stdout giữ nguyên khi exit 1; không in thêm khối `error`, vì lệnh chạy đúng còn check thì đỏ. Lệnh dùng sai vẫn exit 2.
- Đã kiểm (`validated`): luật secret "cả dòng là tên và giá trị có ít nhất một chữ số" báo nhầm 0 dòng trên 2.992 file của repo; luật rộng hơn báo 159 dòng nên bị loại.
- Đã kiểm: `pnpm-lock.yaml` là lockfile duy nhất đang được soi.
- Giả định (`assumed`): không có script nào của người dùng dựa vào exit 0 khi check đỏ. Nếu sai, script đó dừng sớm hơn trước.
- Giới hạn biết trước: secret không dấu nháy mà không có chữ số thì vẫn lọt.
