# 20261230-145122-actionable-cli-errors

## Context & Problem Statement

Báo cáo audit 15-30/12 cho thấy agent mất lượt vì lỗi không nêu lệnh đúng.

## Scope & Boundaries

Chỉ các tiêu chí dưới đây. Ngoài phạm vi: đọc PDF, promote task thành epic, lệnh xóa task cancelled, tự sinh slug từ tiêu đề có dấu.

Giả định (assumed): số liệu từ báo cáo người dùng dán, chưa đo lại.

Premortem: gợi ý mới bắn sai với lệnh hợp lệ; check giữ các lệnh hợp lệ sẽ bắt được.

## Mục tiêu

Khi gõ sai lệnh, agent thấy ngay lệnh đúng trong lỗi và sửa được ở lượt kế tiếp.

## Tiêu chí

- ac-1: Cờ lạ của harnix tool run-summary đứng trước dấu -- cho lỗi kèm gợi ý đặt cờ đó sau --.
- ac-2: Cờ không tồn tại của harnix workflow cho lỗi kèm tên cờ gần giống nhất, nếu có.
- ac-3: Glob --input chứa dấu + mà không khớp file nào cho lỗi nêu cách lặp --input; đường dẫn có dấu + khớp file vẫn được chấp nhận.
- ac-4: Lỗi --add-criterion thiếu check liệt kê id các check đang có của task.
- ac-5: harnix repo-map --refs nhận chuỗi dạng file:symbol cho lỗi kèm lệnh --refs symbol --path file đã điền sẵn.
- ac-6: Lỗi của --init-epic đưa lệnh mẫu --init-epic, không phải --init.
- ac-7: --member của --init-epic nhận cwd và command riêng, được ghi vào required check của đúng member đó; cú pháp title|slug cũ không đổi kết quả.

## Hợp đồng

Cú pháp --member được mở rộng tương thích ngược. Không đổi exit code, không đổi TaskRecord. Giữ nguyên việc từ chối tiêu đề có dấu khi thiếu --slug.

## Rủi ro

Lệnh trong member có ký tự | bị cắt sai: command đứng cuối và nhận trọn phần còn lại, có test.

## Hoàn tác

Một lần revert commit của task; không đổi dữ liệu đã lưu.
