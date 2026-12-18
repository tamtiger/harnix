# PRD: repo-map --changed và --context, nhắc repo-map khi viết prompt

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Một agent đã bỏ qua `harnix repo-map` ở prompt đầu tiên của một bài toán so sánh nhánh (`origin/production`). Phân tích với mã nguồn cho thấy ba khoảng trống thật (các điểm còn lại của góp ý đã có: hook PreToolUse, preamble ủy thác khi gọi `Task`/`Agent`, repo-map trong các skill, số đo trong `scripts/audit-agent-usage.mjs`):

1. `repo-map` chỉ đọc working tree: không có cách hỏi "file nào và symbol nào đổi giữa hai nhánh", nên agent chuyển sang `git diff`/`git show` và bỏ repo-map.
2. Muốn hiểu một file agent phải gọi ba lệnh (`--outline`, `--impact`, `--tests`); model chọn công cụ ít vòng gọi nhất.
3. Rule và hook chỉ nhắc ở lúc gọi tool. Khi người dùng nhờ viết prompt, brief hoặc plan cho agent khác (không có tool call), không có gì nhắc ghi sẵn lệnh repo-map vào nội dung đó.

Đây là member cuối của epic nên đóng epic bằng bản minor `2.47.0`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `harnix repo-map --context <path> [--limit <1-20>] [--depth <1-3>] [--format compact]`: một lệnh gộp outline, impact, tests (mỗi phần tối đa 10 mục mặc định).
  - `harnix repo-map --changed <base>` và `<base>..<head>` [`--limit`, `--offset`, `--format compact`]: file đổi, status, +/-, symbol bị ảnh hưởng, và dependents/tests khi không có `<head>`.
  - Chỉ dẫn viết prompt/brief/plan cho agent khác trong khối luôn nạp, `delegation.md`, `harnix-review`.
  - Đồng bộ tài liệu, `scripts/audit/catalog.mjs`, version `2.47.0` (`--fold-dev`), CHANGELOG.
- **Out-of-Scope (Non-Goals)**:
  - Không lập chỉ mục theo git ref (chỉ đọc nội dung từng file đổi bằng `git show`, không xây cache cho ref).
  - Không đổi hook (PreToolUse đã có), không thêm soft-block, không telemetry mới (audit hiện có đủ).
  - Không nâng bất kỳ trần token nào; nếu khối luôn nạp hết chỗ thì rút gọn chữ cũ.
  - Không thêm lệnh public mới (chỉ hai cờ của `repo-map`).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `--context <path>` ra đúng một dòng JSON gồm outline, impact, tests; `--limit` 1-20; `--format compact`; path lạ trả `not-found` kèm suggestions; dùng chung với chế độ khác báo lỗi kèm hint.
- **ac-2**: `--changed <base>` / `<base>..<head>`: path, status, +/-, trang 20 file với `--offset`, symbols bị ảnh hưởng theo hunk từ nội dung phía head; có dependents và tests khi không có `<head>`.
- **ac-3**: Chỉ đọc, không shell; ref xấu, không phải repo Git, ref không tồn tại, quá 10 giây đều ra lỗi JSON một dòng có hint.
- **ac-4**: Chỉ dẫn viết prompt/brief/plan và `--changed` có mặt ở khối luôn nạp, `delegation.md`, `harnix-review`; mọi trần token giữ nguyên; `pnpm test:gates` xanh.
- **ac-5**: Tài liệu, catalog audit, version `2.47.0` kèm CHANGELOG đồng bộ.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Logic mới ở `src/core/repo-map/changed.ts` và `context.ts` (mỗi file ≤ 300 dòng code, complexity ≤ 20); `src/commands/repo-map-internal.ts` chỉ nối dây; git chạy qua `src/utils/git.ts` (`runGit`, mảng đối số, không shell) qua một runner được inject để test không cần git thật; core không import Commander.
- Ref được kiểm bằng danh sách ký tự cho phép và không bắt đầu bằng `-`; luôn đặt `--` trước đường dẫn; hunk đọc bằng `git diff -U0`; nội dung file phía head qua `git show <head>:<path>` bị chặn 256 KiB và chỉ cho file mà đường dẫn vượt qua `normalizeRepositoryPath`.
- Đầu ra luôn một dòng JSON; lỗi theo hợp đồng `{ ok:false, error:{ exitCode, message, hint } }`; không in đường dẫn tuyệt đối.
- Hook không được chạy `--changed`/`--context` (ràng buộc "hook không chạy repo-map" giữ nguyên).
- Không regenerate golden để test qua; tuân thủ `.harnix/spec/guides/`.

## 5. Assumptions (Giả định)
- **validated**: `extractFileSymbols(content, extension)` là hàm thuần đọc nội dung, dùng được cho nội dung từ `git show`; `runGit` nằm ở `src/utils/git.ts`; `outlineRepoMap`, `impactRepoMap`, `impactRepoMapTests` có sẵn trong `service.ts`.
- **validated**: khối luôn nạp đã sát trần (`alwaysLoaded` 1540); `delegation.md` 82% và `harnix-review` 61% còn chỗ.
- **assumed** (impact trung bình): `validateRepoMapOptions` và `cli-contract.test.ts`/`catalog-drift.test.ts` chỉ cần thêm hai cờ vào danh sách; nếu catalog đòi mục riêng thì thêm trong cùng task.
- **assumed** (impact trung bình): `--changed` với `<head>` khác working tree không có dependents/tests vì chỉ mục phản ánh working tree; hợp đồng nêu rõ bằng trường `headSource: "git"`.
- **unknown** (impact thấp): hiệu năng `git diff -U0` trên diff rất lớn; chặn đầu ra 1 MiB và trả `truncated: true`.

## 6. Premortem
- Cửa hai chiều: thêm cờ mới chỉ đọc, một lần revert hoàn nguyên. Epic đóng bằng bản minor nên đây là thay đổi công khai: sau khi phát hành không đổi tên cờ mà không có alias.
- Nguyên nhân thất bại chính: symbol "bị ảnh hưởng" sai vì hunk của phía head lệch với nội dung đọc. Tripwire: test fixture git thật có một hunk giữa hai symbol và một file bị xóa/đổi tên cho kết quả sai; dừng và rút về chỉ trả path, status, +/- (không symbol) cho nhánh đó.
- Nguyên nhân thứ hai: câu mới làm khối luôn nạp vượt trần. Tripwire: `test:gates` đỏ ở instruction-budget; xử lý bằng rút gọn chữ cũ, không nâng trần.
