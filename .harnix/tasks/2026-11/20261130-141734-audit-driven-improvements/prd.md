# PRD: Cải tiến Harnix từ số liệu audit agent

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Task `20261130-141723-agent-usage-audit` (v2.41.1) cho lần chạy đầu của `scripts/audit-agent-usage.mjs`. Task này biến số liệu đó thành cải tiến, nhưng chỉ làm những gì số liệu thực sự đỡ được. Khi tách số liệu theo ngày session (`--since`), ba giả thuyết ban đầu thay đổi:

| Giả thuyết ban đầu | Số liệu sau khi tách theo ngày | Kết luận |
| --- | --- | --- |
| Kiro mang hướng dẫn cũ (16 lệnh đã gỡ, 3 skill không tồn tại) nên cần finding `doctor` mới | 0 lệnh lỗi thời trong 21 session Kiro từ 2026-10-01; số 16 đến từ session cũ hơn. `harnix doctor --global` đã có `global-managed-outdated`, `global-managed-obsolete`, `global-managed-deleted`, và báo `kiro: installed` không có finding | Bác: không thêm finding |
| `--brief` đi với `--tick` hay thất bại | `harnix workflow --tick all --brief` chạy được ở bản hiện tại; các lỗi đó từ session trước 2.40 | Bác: đã sửa trước đó |
| Kiro dùng `repo-map` rất ít (8/655 lệnh) | Câu hướng dẫn `repo-map` đã nằm trong khối luôn nạp từ 2026-11-09 và Kiro vẫn 2/448 ở các session từ 2026-11-10; Kiro không có hook PreToolUse đã kiểm chứng; không có session Kiro nào từ 2026-11-20 | Không có đòn bẩy trong phạm vi (trần token của khối luôn nạp không được nâng); ghi lại, đo lại khi có session Kiro mới |

Còn một phát hiện có bằng chứng và sửa được rẻ: danh sách id có hai quy ước. `--with-check` dùng `criteria=ac-1+ac-2` còn `--criteria`, `--criterion`, `--evidence-ids`, `--check` và `--epic-order` chỉ nhận dấu phẩy hoặc khoảng trắng. `harnix workflow --set-check <id> --criteria "ac-1+ac-4"` trả `TaskRecord v3 validation criterion coverage is invalid for check ...: contains invalid criterion ID format.` mà không nói vì sao. Từ 2026-11-25 đã có bốn lỗi loại này ở Claude (và chính tôi gặp trong phiên làm task audit), nhiều nhất trong các lỗi còn lại.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `splitList` (`src/commands/workflow-handler-utils.ts`) nhận thêm dấu `+` làm dấu phân tách; mô tả cờ trong `workflow-command.ts`, `src/templates/harnix/workflow.md` (rồi `pnpm selfhost:sync`), `docs/HARNIX_WORKFLOW.md`, `--schema` nêu các dấu được chấp nhận.
  - Mục "Cải tiến chốt từ lần chạy đầu" trong `docs/AGENT_USAGE_AUDIT.md`, kể cả các đề xuất bị bác và cách đo lại.
  - Đồng bộ AGENTS.md, README.md, `docs/HARNIX_PRD.md`, CHANGELOG, phiên bản 2.41.2.
- **Out-of-Scope (Non-Goals)**:
  - Không thêm finding `doctor` (số liệu bác bỏ).
  - Không sửa khối luôn nạp, không nâng trần token, không thêm hook cho Kiro (chưa kiểm chứng; cần research riêng).
  - Không đổi hành vi nào của `--with-check` hay `--input` (chuỗi glob có dấu `+` hợp lệ, nên `splitGlobList` giữ nguyên).
  - Không chạy `harnix update --global` trên home thật.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: docs/AGENT_USAGE_AUDIT.md có mục 'Cải tiến chốt từ lần chạy đầu' nêu từng cải tiến được chọn và từng đề xuất bị bác, mỗi mục kèm số liệu nguồn (số đếm, không đường dẫn) và loại cần duyệt; đề xuất doctor 'hướng dẫn lỗi thời' bị bác vì không có lệnh lỗi thời nào trong 21 session Kiro từ 2026-10-01 và doctor đã có global-managed-outdated, obsolete, deleted.
- **ac-2**: Các cờ nhận danh sách id (--criteria, --criterion, --evidence-ids, --check, --epic-order) chấp nhận dấu + làm dấu phân tách bên cạnh dấu phẩy và khoảng trắng, như đặc tả của --with-check: 'harnix workflow --set-check <id> --criteria ac-1+ac-2' ra cùng kết quả với 'ac-1,ac-2' thay vì lỗi 'contains invalid criterion ID format'; có test hồi quy cho splitList và một test tích hợp qua handler.
- **ac-3**: Mô tả cờ --criteria trong 'harnix workflow --help', template workflow.md, docs/HARNIX_WORKFLOW.md và --schema nêu các dấu phân tách được chấp nhận (phẩy, cộng, khoảng trắng) và khớp nhau; test cli-contract xanh.
- **ac-4**: AGENTS.md, README.md, docs/HARNIX_PRD.md và CHANGELOG đồng bộ; phiên bản gói 2.41.2; trần token không được nâng.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- `+` chỉ thêm vào danh sách id (criterion, check, evidence, task id): các id này không chứa `+` (ID task khớp `^\d{8}-\d{6}-[a-z0-9]+(?:-[a-z0-9]+)*$`), nên không có đầu vào hợp lệ nào đổi nghĩa. Danh sách glob (`--input`) dùng `splitGlobList` và không đổi.
- Chỉ nới đầu vào, không đổi tên cờ, enum, trường hay mã thoát; không đụng `behavior-snapshot.golden.json` trừ dòng mô tả cờ nếu test đòi, và chỉ chạy `HARNIX_UPDATE_GOLDEN=1` cho đúng thay đổi đó.
- Test trước, mỗi test file không quá 400 dòng, import theo alias `src/...` và `test/...`, `pnpm test:gates`, `pnpm lint` và `pnpm typecheck` xanh; trần token không đổi (`src/templates/harnix/token-budgets.json` giữ nguyên).
- Văn bản có dấu `\` chỉ sửa bằng Edit hoặc Write. Số liệu trong tài liệu là số đếm, không có đường dẫn.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions (Giả định)
| Giả định | Trạng thái | Tác động nếu sai |
| --- | --- | --- |
| `splitList` chỉ dùng cho danh sách id | validated (nơi dùng: criterion, evidence-ids, check, criteria, epic-order; xem `workflow-handlers.ts`, `workflow-lifecycle-handlers.ts`) | Một nơi dùng cho glob sẽ bị cắt sai ở dấu `+`; test tích hợp bắt |
| Lỗi `--tick --brief` đã được sửa ở bản hiện tại | validated (chạy `harnix workflow --tick all --brief` thành công trong phiên 2026-11-30) | Còn lỗi thì thêm một criterion |
| Không có lệnh lỗi thời trong session Kiro từ 2026-10-01 | validated (audit `--since 2026-10-01`: 21 session, `staleCommands` 0) | Cần finding doctor |
| Kiro không có session nào từ 2026-11-20 | validated (audit `--since 2026-11-20`: 0) | Số liệu repo-map của Kiro đã cũ; đo lại khi có session mới |
| `harnix doctor --global` báo Kiro `installed` không finding trên máy này | validated (chạy chỉ đọc 2026-11-30) | Có finding thì đã có mã sẵn |
| Một người dùng, một máy | validated | Không suy ra cho mọi người dùng |
