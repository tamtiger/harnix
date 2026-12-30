# 20261230-145123-accurate-session-metrics

## Context & Problem Statement

session-report đếm thiếu skill nạp qua CLI, gộp lỗi harnix với lỗi build, và context còn nội dung không liên quan.

## Scope & Boundaries

Chỉ các tiêu chí dưới đây. Ngoài phạm vi: đọc PDF, promote task thành epic, lệnh xóa task cancelled, tự sinh slug từ tiêu đề có dấu.

Giả định (assumed): số liệu từ báo cáo người dùng dán, chưa đo lại.

Premortem: gợi ý mới bắn sai với lệnh hợp lệ; check giữ các lệnh hợp lệ sẽ bắt được.

## Mục tiêu

Số đo session phản ánh đúng việc nạp skill và lỗi harnix, context tự chèn bớt nội dung không liên quan.

## Tiêu chí

- ac-1: session-report có trường mới đếm lệnh harnix skill <name> --raw chạy qua shell trên mỗi nền tảng đọc được; skillLoads giữ nguyên nghĩa.
- ac-2: session-report có trường mới đếm riêng lỗi của lệnh harnix; toolErrors giữ nguyên nghĩa.
- ac-3: Khi task đang planning có relevantPaths, learning candidate không chung vùng đường dẫn nào không được chèn; task chưa có relevantPaths giữ hành vi cũ.
- ac-4: Advisory của --init-epic không nêu epic chưa bắt đầu đã quá 30 ngày.
- ac-5: sổ vấn đề đã sửa, đã hoãn, đã bác trong docs/AGENT_USAGE_AUDIT.md và quy trình audit chỉ đọc phần mới.

## Hợp đồng

Đầu ra session-report chỉ thêm trường. Ngưỡng 30 ngày là giả định, người dùng có thể đổi trước ready.

## Rủi ro

Lọc learning quá tay làm mất bài học chung: chỉ lọc khi task có relevantPaths.

## Hoàn tác

Một lần revert commit của task; không đổi dữ liệu đã lưu.
