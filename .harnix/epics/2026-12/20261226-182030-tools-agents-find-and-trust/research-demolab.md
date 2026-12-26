# Khảo sát google-gemini/demolab

- **Nguồn:** https://github.com/google-gemini/demolab, commit `19edd061dae1c4d792928177b7b8a16f0de8e7b6` (2026-12-24), bản 1.3.0, Apache-2.0. Đọc ngày 2026-12-26.
- **Cách đọc:** tải về thư mục tạm, không chạy mã. Đọc trọn bốn `SKILL.md` và `qa_capture.mjs`; đọc phần đo tương phản của `layer_pipeline.mjs`; đọc lướt `nb3.py`, `nano-banana-3.md` và mục lục `prompt-recipes.md` vì chúng chỉ nói về sinh ảnh.
- **Câu hỏi:** phần nào của demolab giải quyết được một chỗ thiếu mà audit đã thấy ở Harnix?

## Quyết định

| Phần | Quyết định | Lý do |
|---|---|---|
| `deep-research`: chia câu hỏi, hạn mức lượt tìm, trả kết quả dở, một lượt bổ sung, mục chưa giải quyết | Làm (task `tool-discovery-guides`, ac-12) | `harnix-research` chỉ xử lý một ẩn số mỗi lần, trong khi yêu cầu thật thường rộng |
| `qa_capture.mjs`: nhiều cỡ màn hình, HTTP, lỗi trang, ảnh hỏng trong một lượt | Làm (task `browser-page-check`) | `browser shot` chỉ một cỡ và không báo lỗi |
| `gemini-frontend-design`: quy tắc đo được | Làm một phần, trong guide UI | Chỉ lấy: chữ chính thấy được khi hiệu ứng chưa chạy, trang công cụ mở thẳng vào nội dung, transition nêu rõ thuộc tính |
| `gemini-frontend-design`: màu, số cỡ chữ, kiểu hero, câu chữ | Bác | Là gu thẩm mỹ, được viết cho thói quen của Gemini, dễ trái với hệ thiết kế có sẵn của dự án |
| Đo tương phản trên ảnh chụp | Hoãn | Cần `sharp` và ngưỡng chưa được kiểm ngoài loại trang của họ |
| `research-visuals`, `nano-banana-parallax` | Bác | Cần khóa API và gọi mạng để sinh ảnh; ngoài phạm vi Harnix |
| Marketplace, cài qua `npx skills` | Bác | `docs/HARNESS_RESEARCH.md` đã bác marketplace |

## Phản biện

- **weakens:** tỷ lệ thắng nêu trong README (hơn 90% cho `deep-research`, 67% và 75% cho thiết kế) là số tự công bố, repo không kèm dữ liệu hay cách chấm. Không dùng làm căn cứ; hiệu quả phải đo bằng ac-13.
- **weakens:** chạy song song nhiều subagent tốn token hơn. Vì vậy có hạn mức lượt tìm, chỉ dùng cho yêu cầu rộng, và làm tuần tự được khi nền tảng không có subagent (`docs/HARNESS_RESEARCH.md` bác subagent bắt buộc).
- **supports:** phần tiêu chuẩn nguồn và trích nguyên văn khớp với reference `source-verification` sẵn có, nên không cần đổi.
- **unresolved:** chưa biết `browser check` có làm agent bớt báo xong khi giao diện còn sai hay không.

Mã và văn bản được viết lại, không chép; ghi nguồn trong tài liệu upstream khi implement.
