# PRD: Thông điệp lỗi CLI tự chỉ cách sửa và cổng await rõ ràng

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

Audit 3 ngày (2026-12-10 đến 2026-12-13, Claude Code, 17 session, `--since 2026-12-10`) cho thấy 114/981 lệnh `harnix` lỗi (11,6%, confidence cao). Đọc 3 session làm việc thật thấy các lỗi lặp lại ở nhiều session mà thông điệp không nêu lệnh đúng:

- `--task <id>` dùng với action không nhận nó: thông điệp `--task works with workflow --transition only together with --dry-run` không có dòng `Gợi ý:` và không nêu action nào nhận `--task` (2 session).
- `Verification input digest does not match ...` không có hint hành động; một session lặp lại 2 lần (`src/core/verification/input-digest.ts:135`).
- Cờ bắt buộc thiếu bị báo từng cái một qua nhiều lượt gọi (`--add-decision`, `--add-criterion`) (1 session).
- `--remove-check` không đụng `plan.md`, nên `plan.md` còn nhắc `[chk-id]` đã bỏ và cổng ready chỉ báo sau (`src/core/workflow/ready-artifacts.ts:47`).
- `nextStage: await` không có câu nào nói phải dừng; một session đi tiếp sang `in_progress/implementing` ngay sau preflight `await` (chưa kiểm chứng được là đã có lời duyệt hay chưa, transcript không chứng minh).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Thêm dòng `Gợi ý:` cho lỗi `--task` và lỗi digest; liệt kê action nhận `--task` từ một nguồn dữ liệu duy nhất.
  - Gom mọi cờ thiếu của `--add-decision` và `--add-criterion` vào một lỗi kèm ví dụ.
  - `notice:` khi `--remove-check` để lại tham chiếu `[<id>]` trong `plan.md`/`prd.md`.
  - Trường `awaitHint` (tiếng Việt) trong `--preflight` khi `nextStage` là `await`.
- **Out-of-Scope (Non-Goals)**:
  - Thông điệp `--set-paths`: mã đã có `SET_PATHS_HINT` đúng dạng; chỉ theo dõi bằng audit (decision `d-set-paths`).
  - Chặn `--reviewed` bằng dấu xác nhận do CLI giữ: để làm quyết định riêng (decision `d-reviewed`).
  - Hint của `--scaffold-docs --force`: đã nói "nội dung hiện có sẽ mất" (xác minh khi chạy thật).
  - Đổi cấu trúc TaskRecord, mã thoát, hay tên cờ (frozen contract).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Chạy một action không nhận --task (ví dụ 'harnix workflow --task <id> --run-check <check>') trả lỗi exit khác 0 có dòng Gợi ý nêu danh sách action nhận --task, sinh từ cùng bảng EDIT_ACTIONS mà FLAG_OWNERS dùng.
- **ac-6**: Chạy '--transition <status>/<checkpoint> --task <id>' không kèm --dry-run trả lỗi exit khác 0 giữ nguyên câu cũ và thêm dòng Gợi ý nêu hai lệnh đúng: thêm --dry-run, hoặc bỏ --task và dùng 'harnix resume <id> --force' để chuyển task.
- **ac-2**: Khi '--evidence' hoặc '--run-checks' bị từ chối với 'Verification input digest does not match', lỗi có dòng Gợi ý nêu 'harnix workflow --run-check <check-id>' (tự chụp digest và ghi evidence) và 'harnix workflow --snapshot --check <check-id>'; không còn thông điệp digest nào thiếu dòng Gợi ý.
- **ac-3**: Chạy '--add-decision <id>' thiếu cả --text và --rationale, hoặc '--add-criterion <id>' thiếu cả --text và --check, trả đúng một lỗi liệt kê mọi cờ còn thiếu kèm một ví dụ lệnh đầy đủ; không báo từng cờ một qua nhiều lần chạy.
- **ac-4**: Chạy '--remove-check <id>' khi plan.md (hoặc prd.md) của task Full còn nhắc [<id>] in một dòng 'notice:' trên stderr nêu file và số dòng còn nhắc id đó cùng việc cần làm; exit code 0 và không ghi vào plan.md; khi không còn dòng nào nhắc id thì không in notice.
- **ac-5**: 'harnix workflow --preflight' ở status ready/ready (nextStage await) trả thêm trường awaitHint (tiếng Việt: dừng chờ người dùng duyệt, và lệnh được phép tiếp theo chỉ sau khi yêu cầu mới nhất cho phép triển khai); các nextStage khác không có trường này.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- Giữ phần đầu thông điệp lỗi nguyên văn, chỉ thêm `Gợi ý:` ở cuối, để regex `ERROR_KINDS` của audit (`scripts/audit/metrics/cli.mjs`) và các test cũ vẫn khớp.
- Danh sách action nhận `--task` sinh từ `src/commands/workflow-flag-owners.ts` (`EDIT_ACTIONS`), không viết tay lần hai.
- `src/core/workflow` và `src/core/tasks` giữ trần 300 dòng code; test kiến trúc (`test/workflow/architecture.test.ts`) không được nới.
- `awaitHint` là trường thêm vào (additive) của `--preflight`; chỉ cập nhật `test/workflow/behavior-snapshot.golden.json` đúng cho chuỗi mới bằng `HARNIX_UPDATE_GOLDEN=1`.
- Không in đường dẫn tuyệt đối trong thông điệp; hint là chuỗi tĩnh.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions

| Giả định | Trạng thái | Tác động nếu sai |
| --- | --- | --- |
| `EDIT_ACTIONS` + `transition` + `cancel` là toàn bộ action nhận `--task` (`workflow-flag-owners.ts:36-59`) | assumed (subagent đọc, chưa tự kiểm) | Danh sách trong hint sai; kiểm lại khi viết RED |
| `assertNewEvidenceDigests` là nơi duy nhất ném lỗi digest khi lưu evidence mới | assumed | Còn một nhánh digest không có hint; ac-2 yêu cầu "không còn thông điệp nào thiếu hint" nên RED phải quét `src` |
| `--remove-check` chạy sau khi task Full đã có `plan.md` | validated (đọc `remove-check.ts`, không chạm plan.md) | Không |
| `awaitHint` thêm vào preflight không phá `--schema` hay golden ngoài chuỗi mới | assumed | Golden đổi rộng thì replan (risk `r-golden`) |
