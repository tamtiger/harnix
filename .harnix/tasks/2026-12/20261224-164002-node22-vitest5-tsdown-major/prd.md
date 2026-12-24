# Bản major: Node tối thiểu 22, vitest 5, tsdown

## Vấn đề và kết quả mong muốn
- `engines` còn `>=18` trong khi Node 18 đã hết hỗ trợ và toolchain mới không chạy trên đó.
- Kết quả: bản 3.0.0 với sàn Node 22, vitest 5 và tsdown; hành vi CLI không đổi.

## Phạm vi và ngoài phạm vi
- Trong: `engines`, target build, cấu hình build và test, script đóng gói/kiểm, tài liệu hợp đồng, version.
- Ngoài: đổi hành vi CLI, nâng các dependency khác.

## Giả định và ràng buộc
- `validated` (registry, 2026-12-24): vitest 5.1.2 và coverage-v8 5.1.2 cần Node `^22.12.0 || ^24.0.0 || >=26.0.0`, peer vite `^6.4.0 || ^7.0.0 || ^8.0.0`; tsdown 0.23.12 cần Node `^22.18.0 || ^24.11.0 || >=26.0.0`. tsdown chỉ cần khi build, không nâng sàn runtime.
- `assumed`: tsdown giữ được bố cục `dist/` và shebang của tsup; kiểm bằng pack:check và smoke:tarball.
- `assumed`: coverage của vitest 5 đếm khác 3.x có thể làm ngưỡng đỏ; không hạ ngưỡng, dừng lại báo người dùng.
- `unknown` (ảnh hưởng vừa): `isolate: false` và `maxWorkers` còn hợp lệ ở vitest 5; đọc tài liệu vitest 5 trước khi đổi.
- Đổi sàn Node là phá hợp đồng nên lên major (chính sách phiên bản). Người dùng đã yêu cầu lên task cho việc này; duyệt task là duyệt bản major.
- Cài lại CLI trên PATH chỉ khi người dùng đồng ý.

## Tiêu chí chấp nhận
- ac-1 đến ac-4 như trong task.
