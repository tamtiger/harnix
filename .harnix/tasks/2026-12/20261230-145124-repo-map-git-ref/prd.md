# 20261230-145124-repo-map-git-ref

## Context & Problem Statement

Một session đã bỏ sót file chỉ có trên origin/ci vì repo-map chỉ đọc working tree.

## Scope & Boundaries

Chỉ các tiêu chí dưới đây. Ngoài phạm vi: đọc PDF, promote task thành epic, lệnh xóa task cancelled, tự sinh slug từ tiêu đề có dấu.

Giả định (assumed): số liệu từ báo cáo người dùng dán, chưa đo lại.

Premortem: gợi ý mới bắn sai với lệnh hợp lệ; check giữ các lệnh hợp lệ sẽ bắt được.

## Mục tiêu

Agent tìm được symbol chỉ có trên nhánh khác, ví dụ origin/ci, mà không phải checkout.

## Tiêu chí

- ac-1: harnix repo-map --refs <symbol> --ref <git-ref> trả nơi khai báo và dùng symbol theo nội dung tại ref đó.
- ac-2: harnix repo-map --outline <path> --ref <git-ref> đọc được file chỉ tồn tại ở ref đó.
- ac-3: Dùng --ref không đổi working tree, index, nhánh hiện tại và cache repo-map của working tree.
- ac-4: Ref không tồn tại cho lỗi nêu cần git fetch trước; Harnix không tự fetch.

## Hợp đồng

Cờ mới --ref chỉ dùng với --refs và --outline. Slice đầu đo thời gian --refs --ref trên một repo lớn trước khi chốt giới hạn.

## Rủi ro

Repo lớn làm git show từng file chậm: lọc trước bằng git grep tại ref, rồi mới phân tích file khớp.

## Hoàn tác

Một lần revert commit của task; không đổi dữ liệu đã lưu.
