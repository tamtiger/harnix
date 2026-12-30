# Kế hoạch

Mỗi slice: viết test đỏ trước, rồi sửa cho xanh.

- [x] [chk-tool] ac-1: src/core/tools/args.ts: khi token lạ đứng trước -- (use = kept), thêm gợi ý đặt cờ sau --. Giữ gợi ý hiện có cho ambiguous.
- [x] [chk-hints] ac-2: src/cli-hints.ts: dùng closestMatch của src/utils/suggest.ts cho tên option.
- [x] [chk-hints] ac-3: src/core/verification/input-hint.ts: nhắc lặp --input khi glob có +. Không tự tách vì + hợp lệ trong tên file (+page.svelte).
- [x] [chk-hints] ac-4: src/core/workflow/criterion-checks.ts: đưa danh sách check id vào gợi ý.
- [x] [chk-refs] ac-5: src/core/repo-map/refs.ts: nhận ra dạng file:symbol trong nhánh lỗi.
- [x] [chk-epic] ac-6: src/core/workflow/init-task.ts resolveSlug: tên lệnh trong gợi ý lấy theo action đang chạy.
- [x] [chk-epic] ac-7: src/core/workflow/init-epic.ts parseMembers: <title>|<slug>[|cwd=<dir>][|command=<cmd>], command đứng cuối và nhận cả phần còn lại. Cập nhật schema.ts, workflow.md, template, pnpm selfhost:sync.
- [x] Chạy pnpm run lint và typecheck, sạch trước suite.
- [x] [check-suite] Đồng bộ tài liệu, version theo chính sách epic (3.4.0-dev.N, task cuối đóng 3.4.0), chạy toàn bộ suite.
