# Implementation Plan: Lập chỉ mục symbol Rust và tree-sitter trong cache repo-map

## Execution Slices

- [x] [check-1] Slice 1 (RED, ac-1, ac-2): trong `test/unit/core/repo-map/` viết test: bản ghi của file `.rs` có `language: rust`, `kind: source`, `identifiers` đủ struct, enum, trait, fn, const, type, mod; `--query` và `--refs` trên fixture Rust trả khai báo và chỗ dùng. Xác nhận đỏ.
- [x] [check-1] Slice 2 (GREEN, ac-1, ac-2): thêm `rs` vào `extract.ts` (`languageByExtension`, `sourceExtensions`, `referenceLanguages`); nguồn tên theo quyết định D1.
- [x] [check-1] Slice 3 (ac-3): nâng `extractorVersion` lên 3 ở `store.ts` và điều kiện cache cũ (`< 3`); test cache v2 báo cũ và dựng lại một lần; validator vẫn nhận bản ghi cũ.
- [x] [check-1] Slice 4 (ac-4, ac-5): test giới hạn tên, không secret, deterministic; test refresh khi thiếu grammar; test kiến trúc không cho hook nạp WASM.
- [x] [check-suite] Slice 5: đo kích thước cache của `ECC` trước và sau; đồng bộ `docs/HARNIX_PRD.md`, `docs/IMPLEMENTATION_PLAN.md`, `AGENTS.md`, `README.md`; `pnpm version:sync` và CHANGELOG; `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm run test`.

## Patterns to Mirror

- `src/core/repo-map/extract.ts` (`extractRepoMapFile`, `usedNamesOf`) và `extract-symbols.ts` (`declaredNames`, `selectNames`) cho cách một ngôn ngữ vào cache.
- `src/core/repo-map/store.ts` (`extractorVersion`, kiểm tra cache cũ) và `test/integration/scenarios/` cho test freshness đã có (`refreshes a stale cache once`).

## NOT Building

- Không `--impact` hay `--tests` cho Rust; không ngôn ngữ mới; không đổi schemaVersion hay hook.

## Guardrails & Invariants

- Không lưu thân mã nguồn, literal hay secret; giữ `repoMapRecordLimits`.
- Không regenerate golden snapshot, không hạ coverage floor, không sửa test cũ để qua.
- `web-tree-sitter` chỉ được import trong `src/core/repo-map/tree-sitter/`.

## Verification Matrix

| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 đến ac-5 | check-1 | `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios` | focused |
| ac-1 đến ac-5 | check-suite | `pnpm run test` | full |
