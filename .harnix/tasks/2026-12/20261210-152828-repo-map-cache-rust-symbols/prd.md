# PRD: Lập chỉ mục symbol Rust và tree-sitter trong cache repo-map

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

Cache `.harnix/cache/repo-map-v1.json` (schemaVersion 1, extractorVersion 2) do `src/core/repo-map/extract.ts` và `extract-symbols.ts` dựng bằng regex. `languageByExtension` và `sourceExtensions` không có `rs`, nên mọi file `.rs` là `kind: other`: không có `language`, `identifiers` hay `importTargets`. Hệ quả đo được (CLI 2.43.1, repo `ECC`): `harnix repo-map --query helper` và `--refs helper` trả rỗng dù file `.rs` nằm trong cache; Rust chỉ dùng được qua `--outline <path>`, vì outline đọc file trực tiếp bằng tree-sitter (epic `repo-map-symbol-extraction`, bản 2.44.0).

Task này đưa Rust vào cache và để C# dùng cùng nguồn tên symbol với tree-sitter khi grammar sẵn sàng, nhưng không đổi định dạng ngoài việc nâng `extractorVersion`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Thêm `rs` vào `languageByExtension`, `sourceExtensions` và `referenceLanguages` (language `rust`).
  - Tên khai báo Rust (struct, enum, trait, fn, const, type, mod) vào `identifiers` của bản ghi.
  - Nâng `extractorVersion` lên 3; cache cũ được báo cũ và dựng lại một lần (cơ chế `freshness: refreshed` hiện có).
  - Cập nhật PRD, `AGENTS.md`, `IMPLEMENTATION_PLAN.md` về cache và về ai được import `web-tree-sitter`.
- **Out-of-Scope (Non-Goals)**:
  - Không đổi `schemaVersion` (vẫn 1) và không thêm trường bắt buộc mới cho bản ghi.
  - Không lưu thân mã nguồn, literal hay dòng giống secret.
  - Không `--impact` và `--tests` cho Rust (cần phân giải `use crate::...` và `mod x;`): để task sau nếu cần.
  - Không thêm ngôn ngữ khác và không đổi hook; hook không nạp WASM.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Sau khi dựng lại cache, file `.rs` có bản ghi `language: rust`, `kind: source`, `identifiers` gồm các tên khai báo.
- **ac-2**: `--query <tên hàm Rust>` trả file `.rs` kèm `matchedSymbols`; `--refs <tên>` trả khai báo và chỗ dùng.
- **ac-3**: `extractorVersion` mới; cache cũ báo cũ và dựng lại đúng một lần; `schemaVersion` vẫn 1, validator vẫn nhận bản ghi cũ.
- **ac-4**: Không có thân mã nguồn, literal hay secret trong cache; số tên mỗi file trong `repoMapRecordLimits`; kết quả deterministic.
- **ac-5**: Hook và các đường không gọi repo-map không nạp WASM; thiếu grammar thì refresh vẫn thành công.

## 3b. Assumptions và quyết định cần người dùng duyệt

- **Quyết định D1 (nguồn tên Rust)**: (a) regex cho Rust trong `extract-symbols.ts`, đồng bộ, đơn giản, không phụ thuộc WASM, độ chính xác thấp hơn (impl, mod lồng); (b) tree-sitter trong bước refresh (async, `prepareSymbolExtraction(["rs"])` trước khi đọc file), chính xác, nhưng làm refresh nạp WASM (khoảng 15 đến 25 ms mỗi grammar) và làm cache phụ thuộc grammar có mặt. **Người dùng đã chọn (b) ngày 2026-12-10, kèm fallback (a) khi grammar thiếu**, vì nhất quán với `--outline`. Cache lưu cùng một danh sách tên bất kể nguồn nên không cần trường mới.
- **Quyết định D2 (C#)**: có đưa tên C# từ tree-sitter vào `identifiers` không (hiện regex đã phủ 92,7% method). **Đề xuất: chưa**, đo trước khi đổi; chỉ làm Rust trong task này.
- **assumed**, tác động trung bình: `usedNames` (tên dùng để dựng `references`) cho Rust hoạt động với `referenceLanguages` có `rust` mà không cần tree-sitter.
- **unknown**: kích thước cache tăng bao nhiêu trên repo Rust lớn; đo trên `ECC` trước và sau.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- `src/core/repo-map/tree-sitter/` vẫn là nơi duy nhất import `web-tree-sitter`; refresh gọi prepare qua `src/commands/repo-map-internal.ts` như các action khác, không từ hook (`test/workflow/architecture.test.ts` chặn).
- Cache đọc và ghi nguyên tử, chỉ chứa số liệu cấu trúc; không regenerate `test/workflow/behavior-snapshot.golden.json`, không hạ coverage floor.
- Bản phát hành: task đơn lẻ bump patch một lần bằng `pnpm version:sync` (đề xuất `2.44.2`) hoặc minor nếu người dùng coi thay đổi cache là tính năng; kèm CHANGELOG.
