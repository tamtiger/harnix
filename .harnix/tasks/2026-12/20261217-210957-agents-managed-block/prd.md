# PRD: AGENTS.md cập nhật theo khối Harnix, giữ phần riêng của repo

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
`AGENTS.md` gốc của dự án hiện được quản lý nguyên file (`managed("AGENTS.md", "agents-bootstrap", ...)` trong `desiredFiles`, quyết định bằng hash cả file ở `reconcileManagedFiles`). Khi người dùng thêm quy tắc riêng của repo, hash lệch manifest nên `harnix update` coi là `keep-modified` và không bao giờ cập nhật phần Harnix nữa: file bị lệch phiên bản so với `harnix` đang cài (10 rule cũ, thiếu câu repo-map mới). Người dùng muốn `harnix update` luôn đưa phần của Harnix lên bản mới nhất mà giữ nguyên phần riêng của repo.

Quyết định thiết kế: quản lý theo khối có marker (cùng mô hình `locateManagedBlock` đang dùng cho file user-global), không đổi cách quản lý các file khác. Phạm vi chỉ là `AGENTS.md` của dự án; file agent user-global (Claude, Codex, ...) đã có `harnix update --global`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `AGENTS.md` mới sinh có khối Harnix giữa cặp marker; `update` chỉ thay khối khi khối chưa bị sửa.
  - Chuyển file legacy (không marker): nguyên bản thì sinh lại dạng marker; đã sửa thì thay hai mục sinh ra (`## Project profile`, `## Harnix`) bằng khối và giữ phần còn lại; không nhận ra mục nào thì thêm khối cuối file kèm `notice`.
  - Khối bị sửa tay, marker lỗi hoặc trùng lặp: giữ nguyên, `preserved` kèm hint. `--dry-run` không ghi, giữ EOL (CRLF), idempotent.
  - Đồng bộ tài liệu, version `2.47.0-dev.1`, CHANGELOG.
- **Out-of-Scope (Non-Goals)**:
  - Không đổi quản lý file user-global (`update --global`), không đụng platform rules khác.
  - Không tự sửa phần người dùng viết, không tự gộp nội dung trùng lặp ngoài khối.
  - Không thêm lệnh public mới và không thêm cờ mới (hành vi nằm trong `harnix update`).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: AGENTS.md chưa có thì được tạo với khối Harnix giữa marker; có marker và khối chưa sửa mà template đổi thì chỉ khối được thay, nội dung trước và sau giữ nguyên byte, `updated` có AGENTS.md.
- **ac-2**: Legacy không marker: nguyên bản chuyển sang marker; bản đã sửa được lưu bản sao vào `.harnix/tmp/backups/AGENTS.md.<clock>` trước, rồi chỉ hai mục sinh ra được thay bằng khối và dòng `Harnix version: X.` cũ bị xóa (H1 và phần riêng giữ nguyên); không tìm thấy thì thêm cuối file kèm notice, không mất nội dung; kết quả nêu đường dẫn tương đối của bản sao.
- **ac-3**: Khối sửa tay, marker lỗi hoặc trùng thì giữ nguyên và báo `preserved` kèm hint; `--dry-run` không ghi; CRLF giữ nguyên; update lần hai không đổi byte.
- **ac-4**: Tài liệu và bản phát hành đồng bộ; `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Logic khối nằm ở một module mới trong `src/core/managed/` (tối đa 300 dòng code), tái dùng `locateManagedBlock`/`renderManagedBlock`/`appendManagedBlock` của `src/core/global/managed-markers.ts`; không import ngược chiều kiến trúc (`test/workflow/architecture.test.ts`).
- Ghi file bằng `atomicWriteFile` giữ quyền; đường dẫn qua `resolveSafeProjectPath`; không in đường dẫn tuyệt đối.
- Manifest `.harnix/.template-hashes.json` giữ nguyên schema: `generatedHash` của entry AGENTS.md là hash của khối (không phải cả file); manifest cũ đọc không lỗi.
- Heuristic nhận legacy chỉ dựa trên hai heading sinh ra; chỉ thay vùng đó, không bao giờ xoá nội dung ngoài vùng.
- Tuân thủ AGENTS.md và các guide trong `.harnix/spec/guides/`.

## 5. Assumptions (Giả định)
- **validated**: `AGENTS.md` được quản lý nguyên file, hash cả file (đã đọc `desiredFiles`, `reconcileManagedFiles`, `decideWholeFile`). Nếu sai: thiết kế lại từ đầu.
- **validated**: `locateManagedBlock`, `renderManagedBlock`, `appendManagedBlock` có sẵn trong `src/core/global/managed-markers.ts` và giữ EOL.
- **assumed** (impact trung bình): `commands -> core` được phép import module `core/global`; nếu test kiến trúc cấm, chuyển helper marker sang `src/utils` hoặc `core/managed` trong cùng task.
- **assumed** (impact trung bình): bản AGENTS.md legacy đã sửa vẫn giữ hai heading `## Project profile` và `## Harnix`; nếu người dùng đổi tên, nhánh "thêm cuối file kèm notice" bảo đảm không mất dữ liệu nhưng có thể trùng nội dung.
- **unknown** (impact thấp): người dùng có AGENTS.md không nằm trong Git; hướng dẫn `notice` nên nêu việc xem diff trước khi commit.

## 6. Premortem
- Cửa một chiều: không, nhưng không thể dựa vào Git (đính chính sau khi kiểm file thật của repo `his`: AGENTS.md chưa được Git theo dõi). Bản sao `.harnix/tmp/backups/AGENTS.md.<clock>` (git-ignored) được lưu trước khi chuyển legacy đã sửa; dữ liệu người dùng chỉ bị đổi ở vùng hai heading sinh ra và dòng version.
- Cấu trúc khối: H1 `# Project agent instructions` nằm ngoài khối (của người dùng); khối chứa dòng `Harnix version`, `## Project profile` và `## Harnix`. Fixture kiểm thử mô phỏng file `his`: H1, dòng version cũ, năm mục riêng, rồi hai mục sinh ra ở cuối.
- Nguyên nhân thất bại chính: heuristic legacy nuốt nhầm nội dung riêng nằm dưới `## Harnix`. Tripwire: test fixture có mục riêng đặt ngay sau `## Harnix` bị mất; dừng và thay bằng "chỉ thêm khối cuối file" cho mọi legacy đã sửa.
