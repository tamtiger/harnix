# PRD: Bổ sung hint có lệnh sửa chạy được cho các lỗi workflow hay gặp

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Audit 2026-12-07: tỷ lệ lệnh `harnix` thất bại là 215/1196 ở Kiro, 118/1033 ở Claude và 39/543 ở Antigravity. Phần lớn là agent đoán sai cờ chứ không lặp vòng lỗi (Kiro chỉ có 2 chuỗi từ 3 lỗi cùng loại trở lên), và steering đã nạp quy tắc vẫn sai cờ khoảng 40 lần, nên đòn bẩy nằm ở thông điệp lỗi của CLI. Nhiều lỗi hay gặp không có trường `hint` (marker `Gợi ý:` ở `src/cli-hints.ts`), thậm chí khi thông điệp đã nhúng lệnh sửa (check đã fail cần `--replace-check`) thì JSON vẫn không có `hint`. Ngoài ra `--with-check` không kèm giá trị có thể sinh `spec.trim is not a function` (một TypeError thô).

`workflow.md` chỉ còn khoảng 77 token dưới trần nên lời khuyên phải đi theo lỗi, không đi qua cheat-sheet.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Bảng hint duy nhất trong `src/commands/workflow-error-hints.ts` (gộp `fixedHint`, `reasonHint`), nối `Gợi ý:` cho các lỗi nêu trong tiêu chí, kể cả `repo-map`.
  - Hint cho lỗi thiếu giá trị của cờ (`argument missing`) và lỗi `--with-check` rỗng.
  - Test đơn vị, tích hợp và hợp đồng; `docs/HARNIX_WORKFLOW.md`; bump patch và `CHANGELOG.md`.
- **Out-of-Scope (Non-Goals)**:
  - Đổi hành vi cờ, nới tổ hợp cờ, đổi thông điệp gốc hay exit code.
  - `--epic-order --brief`, `--tick --brief`, `--set-paths` (đã đúng ở bản hiện tại).
  - `workflow.md`, skill, hook, trần token, golden snapshot.
  - Bộ đo audit (task `audit-instrument-accuracy`).
  - Chấp nhận cờ `--reset-breaker` do agent tự chạy (ghi nhận từ session OpenCode, chưa xác minh, ngoài phạm vi).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Các lỗi cờ và khởi tạo (workflow --criterion thiếu --met, --evidence chỉ đi với --criterion, --init thiếu tiêu đề hoặc thiếu --slug cho tiêu đề có dấu, --prd-file/--plan-file cần --mode full, --epic xung đột follow-up, --cancel thiếu JSON authorizedBy, repo-map nhận tối đa một cờ truy vấn) đều có trường hint nêu lệnh đúng.
- **ac-2**: Các lỗi nội dung hợp đồng (contractRevision chỉ dùng khi obligation đổi lúc replan, phải persist replan trước contractRevision, thiếu tiêu chí nghiệm thu, giữ nguyên check đã fail, suite thiếu input source và test hoặc lệnh test từ verify-plan) có trường hint riêng nêu lệnh sửa như --replace-check hoặc ví dụ input, thay vì chỉ nhúng trong thông điệp.
- **ac-3**: Lỗi thiếu giá trị của cờ (cờ --with-check đứng cuối lệnh, thông điệp argument missing) và lỗi --with-check rỗng đều có trường hint kèm ví dụ đúng id=...;command=...;criteria=...;input=....
- **ac-4**: Cơ chế hint nằm ở một bảng duy nhất (gộp fixedHint và reasonHint), test hợp đồng khẳng định hint cho mọi thông điệp trên, docs/HARNIX_WORKFLOW.md nêu quy ước, và golden behavior-snapshot không đổi.

## Assumptions (Giả định)
| Giả định | Mức | Tác động nếu sai |
| --- | --- | --- |
| `parseCheckSpec(spec: string)` gọi `spec.trim()` (`init-spec.ts:32`); `spec.trim is not a function` KHÔNG tái hiện được ở 2.41.8 | validated (test thăm dò: cờ thiếu giá trị bị Commander chặn bằng `argument missing`, chuỗi rỗng đi qua lỗi thường) | Lỗi một lần ở Antigravity có thể đến từ bản cũ; ghi `--add-risk`, không sửa mã cho lỗi không tái hiện |
| Lỗi `error: option '--with-check <spec>' argument missing` của Commander và lỗi `--with-check requires "<ví dụ>"` không có trường `hint` | validated (chạy qua `runCli`, JSON lỗi không có `hint`) | Slice 4 thêm hint cho cả hai |
| `--tick --brief`, `--epic-order --brief`, `--set-paths` đã đúng ở bản 2.41.7 | validated (subagent đọc `actions.ts`, `workflow-flags.ts`; số lỗi cũ đến từ session trước) | Nếu sai, thêm tiêu chí ở replan |
| Thông điệp (c) đến (h) và suite-gate chưa có marker `Gợi ý:` | assumed (subagent, chưa tự kiểm từng dòng) | Slice 1 bắt đầu bằng một test liệt kê thông điệp thật trước khi viết bảng |
| Cách `ready.ts:22` (mảng `issues`) hiển thị ra CLI | unknown (trung bình) | Slice 3 truy vết bằng `harnix repo-map --refs` trước khi gắn hint; nếu không có đường gắn gọn thì tách khỏi ac-2 bằng replan |
| Hint ở lớp `src/commands` đủ, không cần đổi lõi | assumed | Nếu lõi phải đổi, ghi decision và giữ chuỗi hint ngoài lõi |

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Lõi `src/core/workflow` không chứa chuỗi hint; hint thuộc lớp `src/commands` (hướng phụ thuộc trong AGENTS.md).
- Hint không chứa đường dẫn máy, secret hay nội dung người dùng; chỉ lệnh `harnix` hoặc giá trị hợp lệ.
- Hợp đồng công khai (trường `ok`, `error.exitCode`, `error.message`, `error.hint`) không đổi; chỉ `hint` xuất hiện thêm.
- Tuân thủ AGENTS.md (file mã tối đa 300 dòng, test tối đa 400 dòng, builder trong `test/support/`, version policy, `pnpm format` trước khi xong) và các guide trong `.harnix/spec/guides/`.
