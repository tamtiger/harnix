# Kế hoạch: tài liệu một nguồn và luật gom task rõ ràng

## Các slice

- [x] [chk-epic-advice] Lời khuyên gộp trong JSON và cảnh báo epic thứ hai (ac-7, ac-8)
- [x] [chk-exercise-init-epic] Kiểm qua CLI (ac-7, ac-8)
- [x] [chk-docs] Gộp hợp đồng, sửa dữ kiện, cắt `AGENTS.md` (ac-1, ac-2, ac-3, ac-4, ac-5)
- [x] [chk-gates] Luật gom task trong skill, đóng epic ở 2.51.0 và test hợp đồng (ac-6)
- [x] [check-lint] Định dạng và ESLint
- [x] [check-typecheck] Kiểm kiểu
- [x] [check-suite] Suite đầy đủ

## Chi tiết

1. **Lời khuyên.** `init-epic.ts` trả `advisories` trong JSON, vẫn in `notice:` ở stderr. `epic-init-advisory.ts` nhận thêm danh sách epic mà mọi member còn `planning`.
2. **Luật gom.** Sửa `harnix-plan/references/epic.md`, dòng Load map trong `harnix-plan/SKILL.md`, `AGENTS.md` và `docs/HARNIX_WORKFLOW.md`: một yêu cầu một epic; việc nhỏ là slice; Lite chỉ khi tách được bằng rủi ro hoặc thứ tự.
3. **Gộp hợp đồng.** Lập bảng đối chiếu từng câu lệch trong `research/` của task, tra mã, rồi gộp tay. `implementation-plan-integrity.test.ts` đang đòi mục (10) có ít nhất hai bản; đổi thành đúng một bản và thêm test tiêu đề không lặp.
4. **Dữ kiện.** Số lệnh public, đường dẫn guide, mục 3.11, OpenCode và Cursor; test so số lệnh với CLI.
5. **`AGENTS.md`.** Lập bảng luật cũ và nơi chứa mới, chuyển lịch sử sang `CHANGELOG.md` hoặc tài liệu sở hữu. Câu nào chuyển thì test ghim câu đó chuyển theo.

6. **Đóng epic.** Đây là member cuối: `pnpm version:sync 2.51.0 --fold-dev`, rồi chạy `harnix-review` một lần trên toàn bộ diff của epic.

## Quay lui

Phần mã và phần tài liệu là hai nhóm thay đổi riêng, revert độc lập được.
