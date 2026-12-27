# Kế hoạch

## Lệnh kết thúc được dạy

`harnix workflow --run-checks --criterion <ids> --met --transition verifying/finishing --finish --brief`

Với task Full đơn lẻ, chạy `harnix-review` trước lệnh này. Bước `verifying/verifying` riêng chỉ còn dùng khi phải ghi bằng chứng bằng tay.

## Các bước

- [x] [chk-exercise-calls] Viết `scripts/exercise-lite-calls.mjs` cho ac-5 và đo bản trước, khi chưa sửa gì: 3 phiên, mỗi phiên một dự án tạm mới, cùng một yêu cầu Lite; ghi trung vị số lời gọi.
- [x] [chk-focus] Viết test đỏ cho ac-2: lời nhắc review có ở task Full đơn lẻ, không có ở task Lite.
- [x] [chk-focus] Viết test đỏ cho ac-3: có một ghi chú `draft` và một `candidate`; hook và preflight chỉ hiện `candidate`; `harnix learning` hiện cả hai; kho chỉ có `draft` thì không in khối nào.
- [x] [chk-focus] Sửa `reviewSkillHints` và `summarizeLearning`; các test cũ mong đợi `draft` được đổi theo hành vi mới, không bỏ test nào.
- [x] [chk-focus] Sửa `harnix-implement`, `harnix-verify` và mẫu `workflow.md` cho ac-1; so tổng số byte với bản trước cho ac-4; chạy `pnpm selfhost:sync`.
- [x] [chk-exercise-calls] Đo lại 3 phiên trên bản mới và so với số đo trước.
- [x] [chk-gates] Cập nhật `docs/HARNIX_WORKFLOW.md`, `docs/HARNIX_PRD.md`, `docs/MAINTAINER_REFERENCE.md` cho ac-6; trong `AGENTS.md` chỉ thay câu cũ, không thêm byte.
- [x] [chk-gates] Tăng phiên bản một lần bằng `pnpm version:sync`.
- [x] [check-suite] [check-lint] [check-typecheck] Chạy toàn bộ kiểm tra, rồi `harnix-review`.

## Hoàn tác

Hoàn tác bản vá. Ghi chú nháp chưa từng bị xóa nên hiện lại ngay.

## Dấu hiệu nên dừng

- Số lời gọi không giảm sau hai lần sửa câu chữ.
- Có phiên bỏ qua check bắt buộc hoặc kết thúc khi check chưa đạt.
