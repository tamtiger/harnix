# Thêm lớp web-tree-sitter cho C# và Rust

- **ID:** 20261210-100419-repo-map-tree-sitter-layer
- **Mode:** full
- **Epic:** 20261210-100417-repo-map-symbol-extraction
- **Status:** completed/finishing
- **Created:** 2026-12-10 10:04:19 +07:00
- **Updated:** 2026-12-10 14:15:59 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 8 | risk-wasm-path: high, risk-unprepared-caller: medium, risk-license: low, risk-parity: medium, risk-package-size: medium, risk-rust-sample: low, risk-rust-init-bug: medium, risk-rust-cache-index: low |

## Goal

Thêm lớp web-tree-sitter cho C#, TypeScript, Python

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `NOTICE` | modified | +7 / -0 |
| `README.md` | modified | +29 / -29 |
| `docs/HARNESS_RESEARCH.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +1 / -0 |
| `package.json` | modified | +3 / -1 |
| `pnpm-lock.yaml` | modified | +21 / -0 |
| `scripts/pack-check.mjs` | modified | +8 / -1 |
| `scripts/smoke-tarball.mjs` | modified | +28 / -1 |
| `src/commands/repo-map-internal.ts` | modified | +3 / -1 |
| `src/core/repo-map/outline-brace.ts` | added | - |
| `src/core/repo-map/outline-helpers.ts` | modified | +2 / -0 |
| `src/core/repo-map/outline.ts` | modified | +6 / -145 |
| `src/core/repo-map/tree-sitter/grammar-loader.ts` | added | - |
| `src/core/repo-map/tree-sitter/language-tables.ts` | added | - |
| `src/core/repo-map/tree-sitter/parser-registry.ts` | added | - |
| `src/core/repo-map/tree-sitter/tree-symbols.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/integration/scenarios/repo-map-tree-sitter.test.ts` | added | - |
| `test/unit/core/repo-map/outline-brace.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/grammar-loader.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/language-tables.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/parser-registry.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/tree-symbols.test.ts` | added | - |
| `test/workflow/architecture.test.ts` | modified | +13 / -0 |
| `tsup.config.ts` | modified | +16 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Khi grammar đã được nạp, extractFileSymbols với cs và rs trả symbol từ tree-sitter với name, kind, startLine, endLine, container và exported đúng trên fixture của từng ngôn ngữ (type, method hoặc hàm; Rust gồm struct, enum, trait, hàm tự do, hàm trong impl với container là kiểu của impl, và khai báo hàm trong trait).
- [x] `ac-2` (met): Trên fixture chung của mỗi ngôn ngữ, mọi symbol mà backend regex tìm được cũng có trong kết quả tree-sitter với cùng name, kind và startLine.
- [x] `ac-3` (met): Khi file wasm thiếu, hỏng hoặc nạp lỗi, extractFileSymbols rơi về regex mà không ném lỗi, và lệnh harnix repo-map --outline vẫn thoát mã 0 với kết quả của regex.
- [x] `ac-4` (met): Đường hook harnix context không khởi tạo web-tree-sitter và không đọc file wasm.
- [x] `ac-5` (met): Gói npm khai báo web-tree-sitter là dependency runtime mới duy nhất và tarball chứa dist/grammars/tree-sitter-c-sharp.wasm và tree-sitter-rust.wasm; pnpm run pack:check pass.
- [x] `ac-6` (met): Từ tarball đã cài vào dự án sạch, harnix repo-map --outline trên fixture C# liệt kê cả class và method (pnpm run smoke:tarball pass).
- [x] `ac-7` (met): pnpm test:gates pass sau khi tài liệu ghi quyết định dùng tree-sitter WASM thay quyết định từ chối AST, và NOTICE nêu giấy phép của web-tree-sitter và các grammar.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của gói — pass (2026-12-10 14:14:53 +07:00)
- [x] `check-ts-extractor` (focused): Test trích xuất bằng tree-sitter, dự phòng và đường hook — pass (2026-12-10 14:10:30 +07:00)
- [x] `check-pack` (focused): Tarball chứa grammar và dependency runtime mới — pass (2026-12-10 14:10:31 +07:00)
- [x] `check-smoke` (focused): Cài tarball vào dự án sạch và chạy repo-map --outline trên fixture C# — pass (2026-12-10 14:11:20 +07:00)
- [x] `check-gates` (focused): Cổng hợp đồng nhanh sau khi đồng bộ tài liệu — pass (2026-12-10 14:11:37 +07:00)
- [x] `check-lint` (full): Lint và kiểm tra định dạng — pass (2026-12-10 14:12:05 +07:00)
- [x] `check-typecheck` (full): Kiểm tra kiểu TypeScript — pass (2026-12-10 14:12:14 +07:00)

## Decisions

- **dec-async-prepare** — API trích xuất giữ nguyên đồng bộ; một bước prepare bất đồng bộ nạp parser ở điểm vào lệnh repo-map, chưa prepare hoặc lỗi thì dùng regex.
  - _Why:_ Chỉ khởi tạo và nạp grammar là bất đồng bộ, parse thì đồng bộ; không phải đổi chữ ký của bốn nơi gọi extractFileSymbols và hook không bao giờ gọi prepare.
- **dec-symbols-only** — Tree-sitter chỉ thay nguồn symbol của extractFileSymbols (outline, refs, class-lookup, symbol-matches); tên trong bản ghi cache và import vẫn do regex, không đổi extractorVersion.
  - _Why:_ Giữ phạm vi nhỏ và định dạng cache nguyên vẹn; mở rộng sang cache là một quyết định riêng khi có số đo.
- **dec-reverse-ast-rejection** — Quyết định dùng parser cú pháp cho repo-map thay thế các mục từ chối AST ở docs/UPSTREAM_MAPPING.md và docs/HARNESS_RESEARCH.md; hai tài liệu phải ghi lại thay đổi này.
  - _Why:_ Người dùng quyết định rõ ràng thêm lớp tree-sitter (2026-12-10) sau khi đo regex C# bỏ sót 51,8% method.
- **trace-door** — Two-way door cho tới khi phát hành: một lần revert gỡ dependency và asset; sau khi publish thì dependency nằm trong bản đã phát hành, nên việc publish là quyết định riêng của người dùng.
  - _Why:_ Verdict của pass one-way door trong pre-ready-risk; task Full vì thêm dependency, asset đóng gói và đổi quyết định đã ghi trong tài liệu.
- **dec-token-principles** — Task này không thêm config, skill, cờ CLI hay thay đổi trần token; hạ tầng tree-sitter không có công tắc cấu hình, tự dự phòng về regex.
  - _Why:_ Đề xuất tiết kiệm token của người dùng (2026-12-10): đừng xây thêm code chỉ để tiết kiệm token; không thêm database, daemon, bộ định tuyến AI, config, skill hay cờ CLI mới khi chưa chứng minh cần; ưu tiên logic TypeScript xác định; mỗi thay đổi chứng minh lợi ích bằng benchmark đơn giản.
- **dec-grammars** — Ship hai grammar C# và Rust, chép lúc build từ devDependency @vscode/tree-sitter-wasm vào dist/grammars; web-tree-sitter là dependency runtime duy nhất mới. TypeScript, tsx, Python, JavaScript giữ regex.
  - _Why:_ Người dùng chọn C# và Rust (2026-12-10) sau khi thấy số đo đa ngôn ngữ trên thư mục dự án cá nhân: regex hàm Rust 0%, method C# 18,5%, trong khi TypeScript 94,2% và Python 95,1% đã gần đủ. Spike: web-tree-sitter 0.25.10 nạp và parse grammar C# và Rust trên Node 18.20.8 và 25 (dưới 80 ms mỗi grammar). Gói grammar không cần có lúc chạy.
- **dec-grammars-by-data** — Danh sách grammar đổi từ C#, TypeScript, Python sang C# và Rust theo số đo; thêm ngôn ngữ sau là một bản ghi trong bảng dữ liệu và một tệp wasm.
  - _Why:_ Người dùng chất vấn lựa chọn cũ sau khi có số đo; TypeScript và Python tốn 1,8 MB mà chưa cải thiện được gì đo được; tsx cần grammar riêng 1,4 MB. Thay thế quyết định ship 3 grammar trước đó.

## Residual risks

- **risk-wasm-path** (high) — Tripwire: smoke:tarball đỏ hoặc repo-map chạy bằng regex sau khi cài từ tarball. Mitigation: dò thư mục grammar bằng new URL tính từ chính module nạp và kiểm tra bằng test cùng smoke. Stop condition: tsup splitting làm dời chunk khỏi gốc dist thì đặt loader ở một entry cố định hoặc replan.
- **risk-unprepared-caller** (medium) — Tripwire: integration test CLI trên fixture C# vẫn ra kết quả của regex. Mitigation: prepare được gọi ở mọi điểm vào của repo-map (lệnh, refresh, query). Stop condition: một điểm vào không prepare được vì ràng buộc kiến trúc thì để điểm đó dùng regex và ghi lại.
- **risk-license** (low) — Tripwire: NOTICE thiếu mục của web-tree-sitter hoặc grammar khiến scan:release đỏ. Mitigation: đọc giấy phép của từng gói đã cài và ghi vào NOTICE. Stop condition: gặp giấy phép không tương thích với gói thì bỏ grammar đó.
- **risk-parity** (medium) — Tripwire: ac-2 đỏ vì kind, container hay exported khác regex (impl và trait của Rust, record và file-scoped namespace của C#). Mitigation: bảng ánh xạ node sang kind là dữ liệu; container của hàm trong impl lấy từ trường type của impl_item; kiểm bằng fixture. Stop condition: một ngôn ngữ cần quá hai ngoại lệ riêng thì ngôn ngữ đó giữ regex và ghi vào residual risk.
- **risk-package-size** (medium) — Tripwire: tarball tăng trên 8 MB không nén so với bản trước (dist hiện 3,9 MB; hai grammar thêm khoảng 6,1 MB). Mitigation: chỉ chép đúng hai tệp wasm. Stop condition: vượt ngưỡng thì dừng và hỏi người dùng giữ C# hay Rust.
- **risk-rust-sample** (low) — Tripwire: bài đo Rust chỉ có 17 file của một repo (ECC), nên recall 0% của regex có thể không đại diện cho mọi mã Rust. Mitigation: ghi cỡ mẫu vào evidence, không khái quát. Stop condition: không có; chỉ báo cáo trung thực.
- **risk-rust-init-bug** (medium) — Tripwire: harnix init thất bại với 'languages contains an invalid ID' ở mọi repo có file .rs (catalog src/catalog/languages.ts có ngôn ngữ rust nhưng languageIds ở src/core/config/config-schema.ts:105 không có). Lỗi có sẵn từ trước epic, ngoài phạm vi: repo Rust không khởi tạo được Harnix nên lợi ích grammar Rust chỉ tới được repo đã có .harnix trước khi thêm file .rs. Mitigation: test tích hợp tạo file Rust sau init. Stop condition: không sửa trong epic này; báo người dùng.
- **risk-rust-cache-index** (low) — Tripwire: symbol Rust chỉ tới được harnix repo-map --outline <path>; --refs và --query không tìm thấy method Rust vì cache repo-map (extract.ts, extract-symbols.ts) không lập chỉ mục tên symbol Rust (đo bằng CLI 2.43.1: --refs helper và --query helper trả rỗng dù file .rs nằm trong cache). Mitigation: ghi vào PRD, báo người dùng; việc đó là non-goal (không đổi bản ghi cache). Stop condition: mở task riêng nếu người dùng muốn tìm Rust theo tên symbol.

## Evidence

- `check-ts-extractor` — pass (2026-12-10 14:10:30 +07:00): pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-pack` — pass (2026-12-10 14:10:31 +07:00): pnpm pack:check — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-smoke` — pass (2026-12-10 14:11:20 +07:00): pnpm smoke:tarball — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-gates` — pass (2026-12-10 14:11:37 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-10 14:12:05 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-10 14:12:14 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-10 14:14:53 +07:00): pnpm test — exit 0
