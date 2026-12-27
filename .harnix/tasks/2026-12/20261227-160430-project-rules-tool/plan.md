# Kế hoạch

Trước khi vào `ready`, đối chiếu lại registry và danh mục sau ba phần trước.

## Các bước

- [x] [chk-rules] Viết test đỏ rồi tạo `src/core/rules/schema.ts` cho ac-1: file rỗng, YAML hỏng, trường lạ, `id` trùng, cả hai loại cấm, glob `../`, quá 100 luật, alias YAML lồng nhau.
- [x] [chk-rules] Viết test đỏ rồi tạo `src/core/rules/imports.ts` cho ac-2: bảng dữ liệu theo ngôn ngữ, trả tên và số dòng; import nhiều dòng, `import type`, `import()` động, `require`, `global using`, `using static`, `from . import x`, `use ... as`, import trong ghi chú, file hơn 32 import, dòng rất dài.
- [x] [chk-rules] Viết test đỏ rồi tạo `src/core/rules/check.ts` cho ac-3: khớp đường dẫn và tên, `except`, giới hạn, file không đọc được, thứ tự kết quả ổn định.
- [x] [chk-rules] Tạo `src/core/tools/rules.ts`, đăng ký, thêm `situations.ts`; trường `rules` trong `src/core/stack/verify-plan.ts` và advisory trong `src/core/workflow/` cho ac-4.
- [x] [chk-exercise-rules] Viết `scripts/exercise-rules.mjs` cho ac-5: fixture C# và TypeScript trên bản build, sạch rồi vi phạm rồi sửa; chạy trên bản sao danh sách file của chính repo này với ba luật hướng phụ thuộc, dưới 10 giây.
- [x] [chk-gates] Tài liệu cho ac-6: `docs/IMPLEMENTATION_PLAN.md` mục 4 (schema file luật, trường `rules`), PRD, `docs/HARNIX_WORKFLOW.md`, `docs/MAINTAINER_REFERENCE.md`, README, `harnix-verify/references/tools.md`, `scripts/audit/catalog.mjs`. Nêu rằng agent chỉ ghi file luật khi người dùng đồng ý.
- [x] [chk-gates] Đóng epic: `pnpm version:sync 3.3.0 --fold-dev`.
- [x] [check-suite] [check-lint] [check-typecheck] Chạy toàn bộ kiểm tra, rồi `harnix-review` một lần trên toàn bộ diff của epic.

## Hoàn tác

Bỏ commit hoặc xóa `rules.yaml` là tắt hẳn. Trường `rules` là trường thêm, vắng mặt khi không có file.

## Dấu hiệu nên dừng

- Ba luật chạy trên repo này báo nhầm dù chỉ một chỗ mà không sửa được bằng bảng dữ liệu.
- Cần phân tích cú pháp đầy đủ mới đúng: thu hẹp ngôn ngữ, không thêm phụ thuộc.
