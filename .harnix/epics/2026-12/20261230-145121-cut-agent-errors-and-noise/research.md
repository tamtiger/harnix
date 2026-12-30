# Đối chiếu báo cáo audit 15-30/12 với mã nguồn (HEAD 763c213b)

Số liệu tổng (session, lệnh, tỷ lệ lỗi) lấy từ báo cáo người dùng dán, chưa đo lại.

| Đề xuất | Kết luận | Xử lý |
|---|---|---|
| Gợi ý cờ lạ run-summary, workflow | đúng (args.ts:58-62, cli-hints.ts:82-111) | member 1 |
| --input a+b | đã có notice khi khai check (3.x); lỗi khớp 0 file chưa nhắc | member 1, không tự tách |
| Tự sinh slug từ tiêu đề có dấu | trái luật ID tiếng Anh (IMPLEMENTATION_PLAN.md:459) | không làm |
| --init-epic gợi ý nhầm --init, --member thiếu cwd/command | đúng (init-task.ts resolveSlug, init-epic.ts parseMembers) | member 1 |
| --promote-to-epic | trái luật không gắn epic hồi tố | chờ người dùng quyết |
| repo-map --ref | đúng, chưa có; --changed chỉ xem phần khác nhau | member 3 |
| repo-map 12-15s, --compact | không tái hiện ở repo này (0,7-2s); --format compact đã có | cần số đo trên repo lớn |
| learning lặp mọi lượt | chỉ chèn khi planning và khử lặp theo sessionId; Antigravity cố ý không khử | member 2 chỉ lọc theo liên quan |
| advisory epic cũ | đúng, không lọc tuổi | member 2 |
| --purge-cancelled | đã có archive --task và từ 3.3.12 được xóa tay khi người dùng yêu cầu | không làm |
| Đọc PDF | đúng, chưa hỗ trợ; cần thêm dependency hoặc parser tự viết | chờ người dùng quyết |
| skillLoads, tách lỗi harnix | đúng | member 2 |
| Cursor supported false | cố ý: chưa kiểm được định dạng transcript | không làm |
| Mục (B) gate và contract | gate chạy đúng thiết kế, chưa kiểm từng thông báo | không lên task |
