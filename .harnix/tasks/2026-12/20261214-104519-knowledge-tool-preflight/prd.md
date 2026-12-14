# PRD: Công cụ harnix tool knowledge ghi và đọc tri thức module, preflight báo mục còn mới hay đã cũ

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Task trước (2.46.1) thêm vào reference `delegation` mẫu scout report và quy ước cache `.harnix/cache/knowledge/<module>.json`. Đó chỉ là quy ước: không có công cụ ghi, không có ai đọc, không ai tính stale, nên agent ở repo khác không biết cache tồn tại và tri thức không tái dùng được giữa các session. Người dùng yêu cầu (2026-12-14) làm cả phần ghi lẫn phần đọc, rồi yêu cầu review cấu trúc mục và replan.

Review cấu trúc phát hiện stale theo `git diff <commitSha>` sai khi cây đang sửa dở (báo fresh nhầm sau khi revert, stale oan sau khi commit) và phụ thuộc Git. Thiết kế mới tính stale bằng băm nội dung file nguồn.

Mục tiêu: tool dựng sẵn `harnix tool knowledge` với `save`, `list`, `remove`, cộng trường `knowledge` trong `harnix workflow --preflight` để agent mới vào repo thấy có tri thức tái dùng và mục nào đã cũ.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Lõi `src/core/knowledge/`: kiểm hợp lệ, slug an toàn, ghi nguyên tử, liệt kê và tính trạng thái bằng sha256, xoá một mục.
  - Tool `knowledge` (builtin, đăng ký trong `src/core/tools/registry.ts`) với `save` (stdin), `list`, `remove`.
  - Trường `knowledge` của preflight, chỉ khi kho có mục.
  - Cập nhật reference `delegation` và test ghim; đồng bộ tài liệu và danh mục audit; script exercise chạy thật bản build.
- **Out-of-Scope (Non-Goals)**:
  - Không lệnh public ngoài `harnix tool`; không đổi hook, manifest hay schema TaskRecord; không nhắc tĩnh trong hook context (để task sau nếu số đo cho thấy cần).
  - Không tự sinh tri thức (không model, không mạng); không vector DB, daemon, bộ nhớ toàn cục.
  - Không tự xoá hay tự làm mới mục stale; không theo dõi phụ thuộc bắc cầu; không mã đo audit mới.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `knowledge save` kiểm hợp lệ (slug, tối đa 30 `sourcePaths` an toàn, evidence `path:line` nằm trong `sourcePaths`), che secret, ghi nguyên tử `schemaVersion`, `savedAt`, `commitSha`, `dirty`, `sourceHashes`.
- **ac-2**: `knowledge list` trả `fresh|stale|invalid` kèm lý do bằng cách so băm, đúng khi cây sửa dở và khi không có Git; chỉ đọc.
- **ac-3**: preflight có trường `knowledge` (tối đa 10 tên mỗi danh sách, 20 mục đầu, hint), chỉ khi có mục, không chạy Git; lỗi thì bỏ.
- **ac-4**: reference `delegation` có `sourcePaths`, hướng dẫn `save|list|remove` và quy tắc stale theo băm; test ghim; trần token không đổi.
- **ac-5**: registry, danh mục audit, README, AGENTS.md, PRD, WORKFLOW và test hợp đồng đồng bộ.
- **ac-6**: `knowledge remove <module>` xoá đúng một mục, từ chối tên không an toàn, báo not-found kèm hint, không xoá file ngoài thư mục tri thức.

## Cấu trúc mục (entry)
```json
{"schemaVersion":1,"module":"slug","savedAt":"ISO 8601","commitSha":"","dirty":false,
 "sourcePaths":[],"sourceHashes":{"path":"sha256"},
 "responsibilities":[],"dependencies":[],"entryPoints":[{"path":"","symbols":[]}],
 "facts":[{"claim":"","evidence":"path:line"}],"inferences":[],"unknowns":[],"confidence":"high|medium|low"}
```
`schemaVersion`, `savedAt`, `commitSha`, `dirty` và `sourceHashes` do tool điền, không do model; `commitSha` và `dirty` chỉ để tham khảo, stale chỉ dựa vào `sourceHashes`.

## Assumptions
- `sha256(content)` như `src/core/repo-map/extract.ts:71` dùng lại được: `validated` (đã đọc mã). Khác biệt kết thúc dòng CRLF/LF có thể làm băm lệch giữa các checkout: `assumed`; xử lý khi triển khai bằng cách chuẩn hoá CRLF thành LF cho file văn bản như digest của task, kiểm bằng test.
- Preflight đọc tối đa 20 mục × 30 file là đủ nhanh (dưới khoảng 300 ms): `assumed`, đo trong exercise; nếu vượt 1 giây thì chỉ tính ở `nextStage` `plan` và replan.
- Trong tool, Git (lấy `commitSha` và `dirty` lúc lưu) chạy qua `context.runProcess`, vì `src/core/tools` không import `node:child_process`: `validated` bằng AGENTS.md; mẫu `src/core/tools/precommit.ts`. Không có Git thì bỏ `commitSha` và `dirty`, vẫn lưu được.
- `.harnix/cache/` được `.harnix/.gitignore` loại: `validated` (task trước).
- Golden preflight (`behavior-snapshot.golden.json`) không đổi vì fixture không có mục tri thức: `assumed`, kiểm khi chạy `pnpm test:gates`.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Hướng phụ thuộc: tool và preflight gọi `src/core/knowledge`, lõi chỉ dùng `utils`; `src/core/tools` không import `node:child_process`, `node:net` hay `fetch`; mỗi tệp `src/core/workflow` và `src/core/tasks` tối đa 300 dòng code.
- Tên module khớp `^[a-z0-9][a-z0-9-]{0,63}$`; `sourcePaths` là đường dẫn POSIX tương đối, không `..`, không tuyệt đối, không symlink thoát; chỉ đọc dưới thư mục làm việc (`safety.ts`); tối đa 30 `sourcePaths` và 200 KiB mỗi mục.
- Nội dung mục là dữ liệu không tin cậy: preflight chỉ in tên module và trạng thái; `redactText` chạy trước khi ghi; không ghi secret, đường dẫn tuyệt đối hay prompt.
- Giới hạn đã biết: băm chỉ thấy thay đổi ở các file đã đọc; phụ thuộc đổi mà file đã đọc không đổi thì mục vẫn báo fresh. Quy tắc "summary là bản đồ" là phòng tuyến cuối, ghi thành risk.
- Trường preflight mới là optional (tương thích ngược) nên cập nhật `docs/HARNIX_PRD.md` và `docs/HARNIX_WORKFLOW.md` cùng task; bump patch một lần (2.46.2) và CHANGELOG; `pnpm selfhost:sync` nếu template `workflow.md` đổi. Tuân thủ `.harnix/spec/guides/`.
