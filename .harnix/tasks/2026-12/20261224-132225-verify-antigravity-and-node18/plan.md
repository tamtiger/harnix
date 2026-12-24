# Kế hoạch: kiểm thật hook Antigravity và gói trên Node 18

## Các slice

- [x] [chk-exercise-agy] Chạy `agy` thật với profile tạm (ac-1, ac-3)
- [x] [chk-antigravity] Sửa registry, adapter và tài liệu theo kết quả (ac-2)
- [x] [chk-exercise-node18] Chạy gói trên Node 18 (ac-4)
- [x] [chk-docs] Kết quả và khuyến nghị trong tài liệu research (ac-5)
- [x] [check-lint] Định dạng và ESLint
- [x] [check-typecheck] Kiểm kiểu
- [x] [check-suite] Suite đầy đủ

## Chi tiết

1. `scripts/exercise-antigravity-hook.mjs`: tạo profile tạm, cài plugin bằng `harnix setup --antigravity`, chạy một phiên `agy --print` với `--log-file`, tìm dấu vết gọi `harnix context`. So danh sách và mã băm file cấu hình của profile thật trước và sau, không in nội dung. Dọn tiến trình và profile tạm.
2. Hook chạy: ghi bằng chứng và bỏ `precedence-unknown` nếu phù hợp. Hook không chạy: chuyển sang sự kiện đã quan sát được, hoặc hạ trạng thái trong registry.
3. `scripts/smoke-node-floor.mjs`: cài tarball bằng Node hiện tại, chỉ chạy `dist/cli.js` bằng Node 18. `smoke-tarball.mjs` dùng một Node cho cả hai việc nên không thay thế được.
4. Ghi kết quả và khuyến nghị vào `docs/HARNESS_RESEARCH.md`, kèm test kiểm mục đó tồn tại. Bump 2.51.0-dev.3.
5. Nếu `agy` đòi đăng nhập mà người dùng chưa sẵn sàng, dừng task này; task tài liệu phía sau vẫn làm được.

## Quay lui

Revert; hai script độc lập với mã phát hành.
