# Gỡ câu lặp giữa workflow.md và các skill

## Bối cảnh

`workflow.md` dùng 2500/2500 token, `harnix-plan` 1698/1700: lần sửa chữ tiếp theo không còn chỗ. So khớp câu giữa khối luôn nạp, `workflow.md` và skill plan, implement, verify ra 39 cặp gần giống; nhiều cặp là lặp một dòng có chủ ý theo `docs/RULE_OWNERSHIP.md`.

## Ứng viên

- Định nghĩa Lite/Full: `workflow.md` và `harnix-plan`.
- Câu về task blocked: `harnix-plan`, `harnix-implement`, `harnix-verify`.
- Câu ủy thác đọc khối lượng lớn: `harnix-plan` và `harnix-implement`.

Giữ nguyên quy tắc commit và branch lặp ở skill: đó là lặp có chủ ý ở điểm rủi ro.

## Giả định

assumed: ba nhóm trên đủ để mỗi file trần còn 40 token; chưa đo từng câu. Không đủ thì dừng và báo, không nâng trần.

## Ngoài phạm vi

Đổi nghĩa quy tắc, thêm quy tắc, sửa khối luôn nạp.
