# Kế hoạch

## Hành vi

| Sự kiện | Có task chưa kết thúc | Kết quả |
|---|---|---|
| `SessionStart`, source `compact` | có | in khối, bỏ qua ô nhớ của phiên, rồi ghi ô nhớ |
| `SessionStart`, source `compact` | không | im lặng |
| `SessionStart`, source khác hoặc thiếu | bất kỳ | im lặng |
| `UserPromptSubmit` | như hiện nay | không đổi |

Mọi lỗi đọc sự kiện hay dữ liệu vẫn thoát 0 như hiện nay.

## Các bước

- [x] [chk-hook] Viết test đỏ trong `test/unit/commands` cho ac-1, ac-2, ac-3: phiên đã nhận khối rồi nén; prompt kế tiếp; source khác; không có task; ngoài dự án; JSON hỏng.
- [x] [chk-hook] Sửa `src/commands/internal-context.ts`: nhận `hook_event_name` và `source`, gửi khối không xét ô nhớ khi nén, ghi ô nhớ sau khi gửi.
- [x] [chk-hook] Viết test đỏ trong `test/platform/claude-global.test.ts` cho ac-4: cài mới, nâng từ bản cũ, có sẵn nhóm `SessionStart` của người dùng, gỡ cài đặt, `shell` trên Windows.
- [x] [chk-hook] Thêm nhóm `harnix-context-compact` vào `src/configurators/claude.ts` và bộ khớp của nó; để `doctor` báo thiếu nhóm như các nhóm khác.
- [x] [chk-exercise-compact] Viết `scripts/exercise-claude-compact.mjs` cho ac-5: tạo dự án tạm, chỉ nạp cấu hình của dự án đó, chạy phiên thật, `/compact`, hỏi id của task, so khớp, rồi xóa dự án tạm. Script chạy tay, không vào gói phát hành và không chạy trong CI.
- [x] [chk-gates] Cập nhật `docs/IMPLEMENTATION_PLAN.md` mục 4.24, `docs/HARNIX_PRD.md`, `docs/MAINTAINER_REFERENCE.md` cho ac-6; trong `AGENTS.md` chỉ thay câu cũ, không thêm byte.
- [x] [chk-gates] Tăng phiên bản một lần bằng `pnpm version:sync`.
- [x] [check-suite] [check-lint] Chạy toàn bộ kiểm tra, rồi `harnix-review` trước khi kết thúc.

## Hoàn tác

Cài lại bản trước rồi chạy `harnix update --global`, hoặc xóa nhóm hook bằng tay. Dữ liệu task không đổi.

## Dấu hiệu nên dừng

- Phiên thật không nêu được id của task sau khi nén.
- Một nhóm hook của người dùng bị thay đổi trong test.
