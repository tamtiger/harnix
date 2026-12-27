# Kế hoạch

Bắt đầu sau `review-page` và chỉ khi người dùng thấy trang đó có ích. Trước khi vào `ready`, đối chiếu lại với mã thật của `src/core/tools/page/`.

## Các bước

- [x] [chk-compare-page] Viết test đỏ rồi tạo `src/core/tools/compare-page.ts` cho ac-1, ac-2: 1, 2, 4 và 5 phương án; tên trùng, tên rỗng, tên chứa `=`; file thiếu, ngoài thư mục, sai chữ ký, quá cỡ.
- [x] [chk-compare-page] Dò tài nguyên bị chặn cho ac-3: `script`, `link` tới mạng, `src` và `url()` tới mạng, `@import`; trả về `blocked` theo từng phương án.
- [x] [chk-compare-page] Dùng lại `page/shell.ts` và phần sao chép của `review-page`; thêm khung so sánh, đổi cỡ, chọn, ghi chú.
- [x] [chk-exercise-compare-page] Viết `scripts/exercise-compare-page.mjs` cho ac-1, ac-4: hai bản HTML và một ảnh, chọn một, sao chép, so từng chữ; đổi cỡ khung; bản mẫu độc không đổi được trang ngoài và không gửi yêu cầu nào tới server đếm cục bộ, có ca đối chứng.
- [x] [chk-gates] Hướng dẫn cho ac-5: `harnix-verify/references/tools.md`, một dòng ở `harnix-plan/references/grilling.md`, `situations.ts` và bí danh; nêu rõ chỉ dùng khi người dùng muốn.
- [x] [chk-gates] Cập nhật PRD, README, `docs/MAINTAINER_REFERENCE.md`, `scripts/audit/catalog.mjs`; tăng phiên bản một lần `3.3.0-dev.3`.
- [x] [check-suite] [check-lint] [check-typecheck] Chạy toàn bộ kiểm tra.

## Hoàn tác

Bỏ commit là đủ; không có dữ liệu lưu lâu dài.

## Dấu hiệu nên dừng

- Bản mẫu cần script mới xem được trong phần lớn trường hợp thật: quay lại plan, không nới `sandbox`.
