# Tài liệu một nguồn và luật gom task rõ ràng

## Bối cảnh

- `docs/IMPLEMENTATION_PLAN.md` có hai bản mục 1–4 đã lệch nhau (F6). `AGENTS.md` dài 77.892 byte, phần lớn kể lịch sử (F7). PRD và `HARNESS_RESEARCH.md` có dữ kiện sai (F11, F12).
- Ngày 2026-12-24, agent tạo 3 epic với 12 task cho một yêu cầu. Skill chỉ giới hạn 2–4 member trong một epic, không giới hạn số epic; lời khuyên gộp chỉ in ở stderr nên bị bỏ lỡ.

## Phạm vi

- **Làm:** `ac-1` đến `ac-8` trong `review.md`.
- **Không làm:** đổi field, enum, transition; chặn cứng việc tạo epic; đổi mode mặc định của `--init-epic`; bỏ dấu `version` trong skill.

## Giả định

| Giả định | Trạng thái | Nếu sai |
| --- | --- | --- |
| Mã phân xử được mọi chỗ hai bản hợp đồng khác nhau | unknown, ảnh hưởng cao; slice 1 lập bảng đối chiếu trước khi sửa | Dừng và hỏi người dùng từng chỗ |
| Lời khuyên trong stdout đủ để agent làm theo | assumed | Cân nhắc chặn cứng ở task sau |

## Ràng buộc

Theo `AGENTS.md` và `.harnix/spec/guides/`. Skill và reference phải nằm trong trần token hiện có, không nâng trần.
