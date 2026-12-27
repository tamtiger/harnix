# Gửi lại khối task sau khi Claude Code nén context

## Vấn đề

Hook bỏ qua khối đã gửi trong cùng phiên. Sau khi context bị nén, khối đó đã mất nhưng phiên vẫn giữ nguyên id, nên hook tiếp tục im lặng. Trong 77 lần nén khi còn task dở dang, 25 lần khối không được gửi lại, và 35 lần agent phải tự chạy lệnh hỏi trạng thái. Số liệu và nguồn: `research/ecosystem.md`.

## Kết quả mong muốn

Agent biết ngay task đang làm sau khi nén, kể cả khi nén xảy ra giữa lượt và chưa có prompt mới.

## Phạm vi

- Thêm một nhóm hook `SessionStart`, matcher `compact`, do Harnix sở hữu trong `settings.json` của Claude Code.
- Lệnh ẩn `harnix context` xử lý sự kiện đó.

Không làm: Kiro, Codex, Antigravity, OpenCode, Cursor; các lý do `startup`, `resume`, `clear`; hook chặn hoặc sửa bản tóm tắt.

## Giả định

- `validated`: Claude Code 2.1.358 chạy `SessionStart` với `source: compact` sau `/compact` và model đọc được stdout. Đã thử bằng phiên thật ngày 2026-12-27.
- `assumed`: nén tự động phát cùng sự kiện như nén bằng tay. Tài liệu chính thức nói vậy, chưa tự thử. Nếu sai, lợi ích chỉ còn ở nén bằng tay.
- `validated`: thêm hook cần người dùng chạy `harnix update --global` sau khi cài bản mới, như các hook trước.
