# Implementation Plan: Sửa regex trích xuất symbol C#

## Execution Slices

- [x] [check-outline-brace] Slice 1 (RED): viết `test/unit/core/repo-map/outline-brace.test.ts` với fixture C# nhỏ lấy từ các ca sót đã đo, xác nhận thất bại (ac-1, ac-2, ac-3, ac-6, ac-7). Ca bắt buộc: `public static class`, `private sealed class`, `internal static partial class`, `public sealed partial class`, `private enum`; class lồng nhau rồi method của class ngoài đứng sau; method interface `Task<X> Foo(CancellationToken ct);`; chữ ký nhiều dòng; `Task<Dictionary<string, int>>`; ràng buộc `where T : class`; expression-bodied `=>`; file-scoped namespace; chuỗi và comment chứa `{`/`(`; một dòng dài 20.000 ký tự có ngưỡng 200 ms; cùng fixture gọi với `ts` và `java` phải bằng kết quả của mã hiện tại (chụp trước khi sửa).
- [x] [check-outline-brace] Slice 2 (GREEN): tạo `src/core/repo-map/outline-brace.ts`, chuyển vào `extractBraceLanguageSymbols`, `processLineSymbol`, `matchTopBrace`, `tryMatchMethod`, `findBraceBlockEnd` cùng ba regex; `outline.ts` chỉ import và giữ `extractFileSymbols`, truyền profile theo phần mở rộng (`cs` dùng profile mới, mọi ngôn ngữ khác dùng profile cũ giữ nguyên bit). Profile mới: modifier tùy ý cho `topContainerRe`; `ScopeState.cls` thành ngăn xếp để nhận type lồng; `methodRe` nhận `;`, `=>`, generic có dấu cách, `where`, một mức ngoặc lồng trong tham số; nối các dòng đến khi ngoặc cân bằng (tối đa 15 dòng); `endLine` là dòng cuối chữ ký khi kết thúc bằng `;` hoặc `=>`, còn lại dùng `findBraceBlockEnd`. Kiểm tra `extract.ts`/`extract-symbols.ts` có gọi hàm đã đổi không (`harnix repo-map --refs`); nếu có, nâng `extractorVersion` đồng bộ cả bốn chỗ (`types.ts`, `store.ts` ba chỗ) và `isOlderExtractorCache`.
- [x] [check-repo-map-regression] Slice 3: chạy toàn bộ `test/unit/core/repo-map` và `test/migration/repo-map-extractor-v2.test.ts`, sửa mọi hồi quy bằng cách chỉnh bản sửa, không chỉnh test cũ (ac-4).
- [x] [check-gates] Slice 4: `pnpm lint`, `pnpm typecheck`, `pnpm format`, rồi `pnpm test:gates` (kích thước file, spec cho mỗi module, kiến trúc, tài liệu) (ac-5).
- [x] [check-suite] Slice 5: bump `pnpm version:sync 2.44.0-dev.1 --summary "..." --kind fixed` và mục CHANGELOG; rà README, AGENTS.md, docs/HARNIX_PRD.md, docs/IMPLEMENTATION_PLAN.md xem có câu nào mô tả độ phủ outline C#, chỉ sửa khi có; chạy `pnpm run test` đầy đủ; chạy lại phép đo `payment-hub` và ghi kết quả vào evidence.

## Patterns to Mirror

- `src/core/repo-map/outline-helpers.ts` và `outline-body.ts`: cách tách phần phụ trợ khỏi `outline.ts`, alias import `src/...`.
- `test/unit/core/repo-map/outline.test.ts`: cách dựng fixture nội dung file và so sánh `RepoMapSymbolOutlineV1`.
- `test/support/builders.ts`: builder dùng chung nếu cần bản ghi.

## NOT Building

- Không tree-sitter, không dependency mới (thuộc `repo-map-tree-sitter-layer`).
- Không trích property, field, operator, event, delegate; không đổi Python, Go, Markdown, TS/JS, Java (profile cũ giữ nguyên bit; chỉ `cs` dùng profile mới).
- Không đổi định dạng cache, trừ trường hợp slice 2 chứng minh phải bump `extractorVersion`.

## Guardrails & Invariants

- Mọi file `src` dưới 300 dòng code, complexity dưới 20; import qua alias `src/...`.
- Không regenerate `test/workflow/behavior-snapshot.golden.json`; không hạ coverage floor trong `vitest.config.ts`.
- Regex tuyến tính, có test chặn backtracking.
- Công cụ đo ở scratchpad không đưa vào repo; chỉ ghi số đo vào evidence.
- Không thêm config, skill, cờ CLI, dependency hay đổi trần token; `pnpm measure:tokens` không tăng khối luôn nạp và skill (đối chiếu trước và sau ở slice 5).

## Verification Matrix

| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | check-outline-brace | `pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts` | focused |
| ac-2 | check-outline-brace | `pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts` | focused |
| ac-3 | check-outline-brace | `pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts` | focused |
| ac-4 | check-repo-map-regression | `pnpm exec vitest run test/unit/core/repo-map test/migration/repo-map-extractor-v2.test.ts` | focused |
| ac-5 | check-gates | `pnpm test:gates` | focused |
| ac-6 | check-outline-brace | `pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts` | focused |
| ac-7 | check-outline-brace | `pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts` | focused |
| ac-1..ac-7 | check-suite, check-lint, check-typecheck | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` | full |
