# PRD: Thêm lớp web-tree-sitter cho C# và Rust

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

`repo-map` trích symbol bằng regex theo từng dòng (`src/core/repo-map/outline.ts`). Đo trên mã thật, regex hiện tại so với tree-sitter (recall type và method/hàm): C# 86,4% và 18,5% (110 file; `payment-hub` 89,5% và 48,2%), Rust 43,0% và **0%** (17 file, 54K dòng, regex không biết `fn`), shell không có và 0%; còn TypeScript 99,4% và 94,2%, Python 98,1% và 95,1%, tsx 98,1% và 90,3% đã gần đủ. Member `repo-map-csharp-regex-fix` đưa regex C# lên khoảng 100% type và 93% method, nhưng regex không thể đúng với mọi cú pháp và mỗi ngôn ngữ mới lại cần regex riêng.

Người dùng quyết định (2026-12-10) thêm một lớp parser cú pháp để dùng cho nhiều ngôn ngữ về sau: `web-tree-sitter` (bản WASM, không cần build native), ship sẵn grammar C# và Rust, giữ regex làm dự phòng. Danh sách grammar đổi từ C#, TypeScript, Python sang C# và Rust sau khi có số đo đa ngôn ngữ (`dec-grammars-by-data`).

Đã kiểm chứng trong phiên này (spike ngoài repo): `web-tree-sitter` 0.25.10 cùng grammar từ `@vscode/tree-sitter-wasm` 0.3.1 nạp và parse được C# và Rust trên Node 18.20.8 và Node 25; mỗi grammar nạp dưới 80 ms. Các loại node Rust cần ánh xạ đã xác nhận: `struct_item`, `enum_item`, `trait_item`, `function_item`, `function_signature_item` (khai báo hàm trong trait), `impl_item` (tên kiểu ở trường `type`, tên trait ở trường `trait`), `mod_item`. Kích thước: C# 5,0 MB, Rust 1,1 MB (dist hiện tại 3,9 MB).

Từ chối AST trước đây (`docs/UPSTREAM_MAPPING.md:62`, `docs/HARNESS_RESEARCH.md:142`) là quyết định đã ghi; task này đảo nó có chủ đích theo quyết định của người dùng và phải cập nhật hai tài liệu đó.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Dependency runtime `web-tree-sitter`; devDependency `@vscode/tree-sitter-wasm` chỉ để chép hai tệp grammar vào `dist/grammars` lúc build (hook `onSuccess` của `tsup.config.ts`).
  - Thư mục `src/core/repo-map/tree-sitter/`: bộ nạp (khởi tạo, dò thư mục grammar, nạp theo ngôn ngữ, phụ thuộc tiêm được), bảng dữ liệu ánh xạ node cú pháp sang kind của Harnix cho `cs` và `rs`, và bộ chuyển cây thành `RepoMapSymbolOutlineV1`.
  - Bước `prepare` bất đồng bộ ở điểm vào lệnh `repo-map` (và `refreshRepoMap`, đường query) để nạp parser; `extractFileSymbols` giữ chữ ký đồng bộ, dùng parser đã nạp khi có, ngược lại dùng regex.
  - `pack:check` và `smoke:tarball` kiểm grammar có trong tarball và chạy được từ gói đã cài.
  - Đồng bộ tài liệu: `docs/HARNIX_PRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/UPSTREAM_MAPPING.md`, `docs/HARNESS_RESEARCH.md`, `README.md`, `AGENTS.md`, `NOTICE`, các template liên quan; bump pre-release `2.44.0-dev.2`.
- **Out-of-Scope (Non-Goals)**:
  - Không đổi tên symbol trong bản ghi cache (`extract-symbols.ts`), không trích import bằng tree-sitter, không đổi `extractorVersion` hay định dạng `.harnix/cache`.
  - Không thêm grammar nào khác ngoài C# và Rust. TypeScript, Python, JavaScript và `.tsx` giữ regex vì đã đạt 90 đến 99% (tsx còn cần grammar riêng `tree-sitter-tsx.wasm` 1,4 MB); shell có lợi ích thấp (138 hàm trong 50 file nhỏ) và grammar 1,3 MB nên để sau. Thêm ngôn ngữ sau chỉ là thêm một bản ghi vào bảng dữ liệu và một tệp wasm.
  - Không tải grammar lúc chạy, không mạng, không daemon, không chạy trong hook.
  - Không dùng tree-sitter để thay đồ thị, tìm kiếm (`minisearch`) hay `impact`.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Khi grammar đã nạp, `extractFileSymbols` với `cs` và `rs` trả symbol từ tree-sitter với `name`, `kind`, `startLine`, `endLine`, `container`, `exported` đúng trên fixture mỗi ngôn ngữ (Rust: struct, enum, trait, hàm tự do, hàm trong `impl` với container là kiểu của `impl`, khai báo hàm trong trait).
- **ac-2**: Trên fixture chung của mỗi ngôn ngữ, mọi symbol regex tìm được đều có trong kết quả tree-sitter với cùng `name`, `kind`, `startLine`.
- **ac-3**: Wasm thiếu, hỏng hoặc nạp lỗi thì `extractFileSymbols` rơi về regex, không ném lỗi; `harnix repo-map --outline` vẫn thoát mã 0 với kết quả regex.
- **ac-4**: Đường hook `harnix context` không khởi tạo `web-tree-sitter` và không đọc tệp wasm.
- **ac-5**: Gói khai báo `web-tree-sitter` là dependency runtime mới duy nhất; tarball chứa `dist/grammars/tree-sitter-c-sharp.wasm` và `tree-sitter-rust.wasm`; `pnpm run pack:check` pass.
- **ac-6**: Từ tarball cài vào dự án sạch, `harnix repo-map --outline` trên fixture C# liệt kê cả class và method (`pnpm run smoke:tarball` pass).
- **ac-7**: `pnpm test:gates` pass sau khi tài liệu ghi quyết định thay thế việc từ chối AST và `NOTICE` nêu giấy phép của `web-tree-sitter` và các grammar.

Bằng chứng bổ sung (không phải check bắt buộc, ghi vào evidence ở bước verify): chạy lại phép đo với tree-sitter bật (C# trên `payment-hub`, Rust trên repo `ECC` trong thư mục dự án cá nhân, chỉ 17 file nên không khái quát), đo thời gian nạp hai grammar lần đầu trên máy phát triển (kỳ vọng dưới 1 giây), kích thước tarball trước và sau.

## 3b. Assumptions

- **validated**: `web-tree-sitter` 0.25.10 với grammar `@vscode/tree-sitter-wasm` 0.3.1 nạp và parse C# và Rust trên Node 18.20.8 và 25; các loại node Rust nêu ở mục 1 (chạy trong phiên này, ngoài repo).
- **validated**: kích thước grammar và `dist` hiện tại (đo trong phiên này).
- **validated**: `tsup.config.ts` dùng `clean: true`, `splitting: true`, target `node18`, `files` chỉ gồm `dist`, `LICENSE`, `NOTICE`; `pack-check.mjs` kiểm danh sách tệp bắt buộc, không có trần kích thước (đọc trực tiếp).
- **validated** (grep 2026-12-10): 12 tệp skill và 2 template (`activation.ts`, `workflow.md`) chỉ hướng dẫn cách gọi `repo-map`, không nêu ngôn ngữ hay độ chính xác của bộ trích xuất; dự kiến không phải sửa `SKILL.md` nào. Grep lại sau khi implement trước khi khẳng định.
- **validated**: đo regex so với tree-sitter trên thư mục dự án cá nhân (nhiều ngôn ngữ): chỉ C#, Rust và shell thật sự kém; TypeScript và Python đã gần đủ (số ở mục 1).
- **assumed**, tác động cao: `web-tree-sitter` tìm `tree-sitter.wasm` lõi cạnh tệp JS của chính nó khi được cài làm dependency; nếu không, `Parser.init({ locateFile })` phải trỏ tới bản chép trong `dist`. Kiểm bằng `smoke:tarball` (ac-6).
- **assumed**, tác động cao: `new URL("./grammars/", import.meta.url)` tính từ chunk của `tsup splitting` vẫn trỏ về `dist/grammars` (chunk nằm cùng gốc `dist` với `cli.js`). Kiểm bằng ac-6.
- **assumed**, tác động trung bình: kind và `exported` của tree-sitter ánh xạ đủ khớp với regex cho C# (record, file-scoped namespace) và Rust (`pub`, `impl`, `trait`) để qua ac-2; nếu không, ngoại lệ riêng theo risk-parity.
- **assumed**, tác động thấp: bốn nơi gọi `extractFileSymbols` do subagent liệt kê (`outline.ts:64`, `class-lookup.ts:30`, `refs.ts:198`, `symbol-matches.ts:60`) đúng; kiểm lại ở slice 3.
- **unknown**, tác động thấp: giấy phép chính xác của từng grammar trong `@vscode/tree-sitter-wasm`; đọc gói đã cài ở slice đóng gói, ghi vào `NOTICE`.

## 3c. Quyết định và rủi ro đã ghi

- Quyết định: `dec-grammars`, `dec-grammars-by-data`, `dec-async-prepare`, `dec-symbols-only`, `dec-reverse-ast-rejection`, `dec-token-principles`, `trace-door` (two-way door cho tới khi phát hành).
- Rủi ro (mỗi cái có tripwire, mitigation, stop condition trong task): `risk-wasm-path`, `risk-parity`, `risk-package-size`, `risk-unprepared-caller`, `risk-license`, `risk-rust-sample`.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- Hướng phụ thuộc `commands/configurators -> core -> utils/pure types` giữ nguyên; `src/core/repo-map/tree-sitter/` không import Commander, Inquirer hay `src/commands`. Chỉ `web-tree-sitter` được import mới, và chỉ trong thư mục này.
- Hệ thống tệp và nạp wasm tiêm được (như `readFile`, thư mục grammar) để test không đụng thư mục thật; test không mutate home thật và không gọi mạng.
- Mọi tệp `src` dưới 300 dòng code, complexity dưới 20, import qua alias `src/...`; bảng ánh xạ là dữ liệu thuần, không logic rẽ nhánh theo ngôn ngữ trong bộ chuyển.
- Hook (`harnix context`) không import và không gọi `prepare`; lệnh ngoài `repo-map` không nạp wasm.
- Không đổi `extractorVersion`, định dạng cache, schema `RepoMapSymbolOutlineV1` hay mã thoát. Lỗi nạp wasm chỉ ghi nhận nội bộ, không in đường dẫn tuyệt đối.
- Không regenerate `test/workflow/behavior-snapshot.golden.json`; không hạ coverage floor.
- Không thêm config, skill, cờ CLI hay thay đổi trần token (`dec-token-principles`): lớp tree-sitter không có công tắc cấu hình, tự dự phòng về regex; `pnpm measure:tokens` không tăng khối luôn nạp và skill.
- Benchmark ghi vào evidence ở bước verify (công cụ đo nằm ngoài repo): recall và precision type/method cho C# và Rust, mỗi ngôn ngữ so regex với tree-sitter trên cùng repo; báo trung thực nếu lợi ích đo được nhỏ.
- Một bump phiên bản duy nhất, pre-release `pnpm version:sync 2.44.0-dev.2` (member giữa epic); phát hành đóng epic `2.44.0 --fold-dev` thuộc member cuối `repo-map-agent-adoption`.
