# Implementation Plan: Thêm lớp web-tree-sitter cho C# và Rust

## Execution Slices

- [x] [check-ts-extractor] Slice 1 (RED, ac-1, ac-2): tạo `test/unit/core/repo-map/tree-sitter/` với fixture ngắn cho `cs` và `rs` (type, method hoặc hàm, container, `public`/`pub`, endLine). Rust: struct, enum, trait, hàm tự do, hàm trong `impl` (container là kiểu của `impl`, kể cả `impl Trait for Kiểu`), khai báo hàm trong trait (`function_signature_item`), hàm trong `mod`. Mỗi test chạy hai lần theo `describe.each(["regex", "tree-sitter"])` trên fixture chung để kiểm tập cha (mọi symbol regex tìm được đều có ở tree-sitter). Xác nhận đỏ vì chưa có module.
- [x] [check-ts-extractor] Slice 2 (GREEN, ac-1, ac-2): `pnpm add web-tree-sitter` và `pnpm add -D @vscode/tree-sitter-wasm` (đúng phiên bản đã spike: 0.25.10 và 0.3.1, ghi chính xác trong lockfile). Tạo `src/core/repo-map/tree-sitter/`: `grammar-loader.ts` (khởi tạo một lần, dò `dist/grammars` bằng `new URL`, nạp lười theo ngôn ngữ, phụ thuộc tiêm được), `language-tables.ts` (dữ liệu: node type -> kind, trường tên, container, quy tắc `exported` cho từng ngôn ngữ), `tree-symbols.ts` (duyệt cây thành `RepoMapSymbolOutlineV1`, signature cắt 160 ký tự như `makeSymbol`). `extractFileSymbols` dùng parser đã nạp cho đúng `ext`, ngược lại regex. Mỗi tệp dưới 300 dòng code.
- [x] [check-ts-extractor] Slice 3 (ac-3, ac-4): test dự phòng (thiếu tệp, tệp hỏng, `Language.load` ném lỗi: kết quả bằng regex, không ném) và test đường hook (`harnix context` chạy với trình nạp giả, bằng chứng là không có lời gọi `init`/đọc wasm). Thêm `prepareSymbolExtraction(extensions)` bất đồng bộ gọi ở `src/commands/repo-map-internal.ts`, `refreshRepoMap`, đường query trong `service.ts` và `freshness.ts`; kiểm bằng `harnix repo-map --refs` mọi nơi gọi `extractFileSymbols` đều nằm sau một điểm vào đã prepare. Test tích hợp `test/integration/scenarios/repo-map-tree-sitter.test.ts`: CLI `--outline` trên fixture C# ra method của tree-sitter, và với trình nạp bị lỗi vẫn ra kết quả regex với mã thoát 0.
- [x] [check-pack] Slice 4 (ac-5): `tsup.config.ts` thêm `onSuccess` chép đúng hai tệp wasm (`tree-sitter-c-sharp.wasm`, `tree-sitter-rust.wasm`) từ `node_modules/@vscode/tree-sitter-wasm/wasm` vào `dist/grammars` (build vẫn chạy khi không có Git, như `sourceCommit`); `scripts/pack-check.mjs` thêm hai đường dẫn bắt buộc và khẳng định `package.json` chỉ có `web-tree-sitter` là dependency mới; đọc giấy phép từng gói để ghi `NOTICE`. Chạy `pnpm run build` trước khi `--run-check`.
- [x] [check-smoke] Slice 5 (ac-6): `scripts/smoke-tarball.mjs` thêm bước chạy `harnix repo-map --outline` trên một fixture C# nhỏ trong dự án sạch và khẳng định có class lẫn method, qua `dist/cli.js` của gói đã cài. Chạy `pack:check` trước.
- [x] [check-gates] Slice 6 (ac-7): đồng bộ tài liệu trước khi sang verify (grep 2026-12-10: 12 tệp skill và 2 template chỉ hướng dẫn cách gọi `repo-map`, không nêu ngôn ngữ hay độ chính xác, nên dự kiến không sửa `SKILL.md` nào; grep lại sau implement trước khi khẳng định): `docs/HARNIX_PRD.md` (mục repo-map, dependency), `docs/IMPLEMENTATION_PLAN.md` (dependency, kích thước gói, script), `docs/UPSTREAM_MAPPING.md` và `docs/HARNESS_RESEARCH.md` (ghi đảo quyết định từ chối AST, kèm lý do và số đo), `README.md`, `AGENTS.md` (cấu trúc thư mục, quy tắc kiến trúc: ai được import `web-tree-sitter`), `NOTICE`; chạy `pnpm selfhost:sync` nếu template workflow đổi; chạy `pnpm test:gates`.
- [x] [check-suite] Slice 7: `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm run test` đầy đủ; bump pre-release một lần bằng `pnpm version:sync 2.44.0-dev.2 --summary <text> --kind added` và mục CHANGELOG (member cuối `repo-map-agent-adoption` mới đóng epic bằng `2.44.0 --fold-dev`); chạy lại phép đo với tree-sitter bật cho cả hai ngôn ngữ (C# trên `payment-hub`; Rust trên repo `ECC`, chỉ 17 file nên ghi rõ cỡ mẫu và không khái quát), so regex với tree-sitter, đo thời gian nạp và kích thước tarball, đối chiếu `pnpm measure:tokens` trước và sau; ghi tất cả vào evidence và báo trung thực nếu lợi ích nhỏ; chạy `harnix-review` một lần trên toàn bộ diff của epic.

## Patterns to Mirror

- `src/core/repo-map/outline-helpers.ts` (`makeSymbol`, kiểu `RepoMapSymbolKind`): hình dạng symbol đầu ra.
- `src/core/repo-map/store.ts` và `service.ts`: cách tiêm phụ thuộc (đọc tệp, đồng hồ) để test không chạm hệ thống thật.
- `tsup.config.ts` (`sourceCommit`): bước build không bao giờ làm hỏng khi thiếu công cụ ngoài.
- `scripts/pack-check.mjs`, `scripts/smoke-tarball.mjs`: danh sách tệp bắt buộc và môi trường người dùng cô lập.
- `test/support/builders.ts`: dựng bản ghi test.

## NOT Building

- Không đổi tên trong bản ghi cache, import, `extractorVersion` hay định dạng cache.
- Không thêm grammar ngoài C# và Rust (TypeScript, Python, JavaScript, tsx giữ regex vì đã đạt 90 đến 99%); không tải lúc chạy; không chạy trong hook.
- Không thay đồ thị, `minisearch`, `impact`.

## Guardrails & Invariants

- Mọi tệp `src` dưới 300 dòng code, complexity dưới 20; chỉ thư mục `tree-sitter/` import `web-tree-sitter`.
- Không regenerate `test/workflow/behavior-snapshot.golden.json`, không hạ coverage floor, không sửa test cũ để qua.
- Không mạng, không ghi ngoài repo, không in đường dẫn tuyệt đối; test dùng trình nạp tiêm được và thư mục tạm.
- Một dependency runtime mới duy nhất (`web-tree-sitter`); gói grammar chỉ là devDependency.
- Không thêm config, skill, cờ CLI hay đổi trần token; `pnpm measure:tokens` trước và sau không tăng khối luôn nạp và skill.
- Phụ thuộc thứ tự epic: làm sau `repo-map-csharp-regex-fix` để regex dự phòng của C# đã được sửa.

## Verification Matrix

| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | check-ts-extractor | `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts` | focused |
| ac-2 | check-ts-extractor | `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts` | focused |
| ac-3 | check-ts-extractor | `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts` | focused |
| ac-4 | check-ts-extractor | `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts` | focused |
| ac-5 | check-pack | `pnpm run pack:check` | focused |
| ac-6 | check-smoke | `pnpm run smoke:tarball` | focused |
| ac-7 | check-gates | `pnpm test:gates` | focused |
| ac-1..ac-7 | check-suite, check-lint, check-typecheck | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` | full |
