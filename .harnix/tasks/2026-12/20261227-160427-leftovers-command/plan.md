# Kế hoạch

## Các bước

- [x] [chk-leftovers] Viết test đỏ cho ac-1, ac-2 trong `test/unit/core/leftovers/collect.test.ts`: năm nhóm, tiền tố hoa/thường, mục `Tripwire`, evidence replan không có `checkId`, evidence cũ bị lần pass mới thay, task trong kho lưu trữ, task hỏng, task đã hủy.
- [x] [chk-leftovers] Tạo `src/core/leftovers/collect.ts` và `classify.ts` (hàm thuần, bảng từ khóa là dữ liệu), dùng lại `listTaskIds` và `mapWithLimit`.
- [x] [chk-leftovers] Viết test đỏ rồi tạo `src/core/leftovers/git-state.ts` cho ac-3 qua `src/utils/git.ts`: không có Git, không có upstream, HEAD rời, hết giờ.
- [x] [chk-leftovers] Viết test đỏ rồi tạo `src/core/leftovers/marks.ts` cho ac-4, ac-5: ghi thêm dưới khóa, đánh dấu hai lần, mở lại, `ref` không tồn tại, dòng hỏng, hai developer, hai dòng cùng thời điểm, `note` có dạng secret.
- [x] [chk-leftovers] Tạo `src/commands/leftovers.ts` và `src/cli-leftovers-command.ts`; đăng ký trong `src/cli-workflow-commands.ts`; lỗi có `hint` như các lệnh khác.
- [x] [chk-gates] Đường tìm ra lệnh cho ac-6: `src/core/tools/situations.ts` và `src/commands/skills-suggest.ts` trả `harnix leftovers --help` cho câu hỏi kiểu "còn gì nữa không", "what is left".
- [x] [chk-gates] Luật số 2 trong `src/templates/harnix/activation.ts`: thêm `harnix leftovers` cạnh `harnix status`, rút chữ trùng trong cùng khối để không vượt trần hiện có. Không nâng trần, không bỏ luật đang được test ghim.
- [x] [chk-gates] Dạy tiền tố `Còn nợ:` ở `finish-cancel.md` và `harnix-exercise/references/evidence.md`; đánh dấu `--done` chỉ sau khi có bằng chứng.
- [x] [chk-exercise-leftovers] Viết `scripts/exercise-leftovers.mjs`: dựng repo Git tạm bằng CLI đã build, chạy đủ vòng liệt kê, đánh dấu, mở lại, lưu kho, rồi dọn sạch.
- [x] [chk-exercise-agent] Viết `scripts/exercise-leftovers-agent.mjs` cho ac-7: 3 phiên `claude -p` song song trong dự án tạm, chỉ nạp cấu hình dự án, khối luật lấy từ bản build. Chạy tay, không vào gói, không chạy trong CI.
- [x] [chk-gates] Tài liệu cho ac-8: `docs/IMPLEMENTATION_PLAN.md` mục 4 (lệnh và schema dòng đánh dấu), `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `docs/MAINTAINER_REFERENCE.md`, `README.md`, `scripts/audit/catalog.mjs`. `AGENTS.md` còn dư 3 byte nên chỉ thay chữ.
- [x] [chk-gates] Tăng phiên bản một lần `3.3.0-dev.1` bằng `pnpm version:sync`.
- [x] [check-suite] [check-lint] [check-typecheck] Chạy toàn bộ kiểm tra.

## Mỗi check chứng minh gì

`chk-leftovers` phủ ac-1 đến ac-5 ở mức hàm và lệnh. `chk-exercise-leftovers` chứng minh lại ac-1, ac-3, ac-4 trên bản build. `chk-exercise-agent` là check duy nhất chứng minh agent thật tìm ra lệnh (ac-7). `chk-gates` phủ ac-6 và ac-8.

## Hoàn tác

Bỏ commit là đủ. File đánh dấu là dữ liệu riêng, bản cũ của Harnix không đọc tới.

## Dấu hiệu nên dừng

- Dưới 2 trong 3 phiên thật gọi lệnh: quay lại plan, không thêm chữ vào khối luôn nạp quá trần.
- Muốn nhóm `owed` đúng mà phải thêm trường vào TaskRecord: dừng và hỏi người dùng.
