# Tính năng mới lấy từ các tool tương tự

- Task: `20261227-160427-leftovers-command`; ngày truy cập mọi nguồn: 2026-12-27.
- Câu hỏi: trong các tính năng Harnix chưa có, cái nào đáng làm, và điều gì có thể lật lại lựa chọn đó?

## Bằng chứng trong repo và nhu cầu

- 1.588 tin nhắn của người dùng từ 1/11 (chỉ đếm): hỏi "còn gì nữa" 33 lần, 29 câu trả lời nêu thêm việc; 84 tin nhắn về giao diện ở 11 repo.
- 87 task xong trong 30 ngày có 146 rủi ro. Từ khóa cho 34 mục, bỏ mục có `Tripwire` hay "Dấu hiệu" còn 20, vẫn lẫn vài mục không phải nợ. Con số 28 nêu trước đó là đếm thô.
- 15 evidence `skipped` tìm thấy đều là ghi chú replan không có `checkId`; không có tiêu chí được miễn.

## Từng tính năng

| Tính năng | Nguồn | Phản chứng | Kết luận |
|---|---|---|---|
| Gom việc còn nợ | GSD `/gsd-audit-uat`: https://github.com/open-gsd/gsd-core/blob/HEAD/docs/COMMANDS.md | `weakens`: việc đã qua vẫn báo mãi (https://github.com/open-gsd/gsd-core/issues/6241), đánh dấu ghi đè chữ gốc (https://github.com/open-gsd/gsd-core/issues/7133), không khớp được mục trong bảng (https://github.com/open-gsd/gsd-core/issues/6281), bỏ sót im lặng (https://github.com/open-gsd/gsd-core/issues/7548) | go; bốn lỗi trên thành ca kiểm |
| Trang duyệt plan và diff | Plannotator, Apache-2.0: https://github.com/backnotprop/plannotator; OpenSpec: https://github.com/Fission-AI/OpenSpec/issues/1176 | `weakens`: diff lớn mất khoảng 20 giây (https://github.com/backnotprop/plannotator/issues/4949), góp ý trên ô bảng mất vị trí hàng (https://github.com/backnotprop/plannotator/issues/5109) | go; có giới hạn cỡ và neo theo dòng |
| So phương án giao diện | Superpowers, MIT: https://github.com/obra/superpowers/blob/HEAD/skills/brainstorming/visual-companion.md | `weakens`: xin cách tắt (https://github.com/obra/superpowers/issues/892), phàn nàn hỏi ép, 40 lượt đồng tình (https://github.com/obra/superpowers/issues/2530) | go sau trang duyệt; chỉ khi người dùng muốn |
| Luật chạy được | Archgate, Apache-2.0, 79 sao: https://github.com/archgate/cli | `weakens`: ESLint và dependency-cruiser đã phủ JS/TS (https://github.com/sverweij/dependency-cruiser); luật của Archgate là mã thực thi và từng bị báo quá giờ oan (https://github.com/archgate/cli/issues/630) | go, làm cuối; chỉ nhận dữ liệu khai báo |

## Thử nghiệm

- Chrome và Edge: trang `file://` sao chép được, dán lại đúng chữ có dấu, ghi được `localStorage`.
- Chrome: `iframe sandbox` chặn script đổi tiêu đề trang ngoài; khung đối chứng không có `sandbox` đổi được. Ở khung đối chứng, CSP chặn cả ảnh và stylesheet từ mạng. Lần thử đầu đọc tiêu đề sau khi nó bị ghi đè nên không có giá trị; đây là lần thử lại.

## Suy luận và giới hạn

- Sự kiện: các dòng có liên kết và số đo ở trên. Suy luận: agent sẽ gọi lệnh khi khối luôn nạp nêu tên nó.
- Tiêu đề và lượt đồng tình của issue đọc qua API tìm kiếm của GitHub, không đọc toàn bộ thảo luận. Tìm kiếm web thường không cho phản chứng nào về chi phí của phương án giao diện; điều đó không chứng minh là không có.
- Chỉ học cơ chế, không sao chép mã.

## Điều kiện xem lại

Agent thật không gọi lệnh; người dùng không dùng nút sao chép sau hai lần duyệt; ba luật trên repo này báo nhầm.
