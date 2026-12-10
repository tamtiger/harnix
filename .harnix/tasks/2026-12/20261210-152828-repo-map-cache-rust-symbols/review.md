# Lập chỉ mục symbol Rust và tree-sitter trong cache repo-map

- **ID:** 20261210-152828-repo-map-cache-rust-symbols
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-10 15:28:28 +07:00
- **Updated:** 2026-12-10 16:02:32 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 2/2 passed |
| Residual risks | 1 | risk-cache-upgrade-paths: low |

## Goal

Để harnix repo-map --query và --refs tìm được symbol Rust (và symbol đọc bằng tree-sitter cho C#): thêm Rust vào bản ghi cache, nâng extractorVersion, giữ schemaVersion 1 và không ghi thân mã nguồn.

## Relevant paths

- `src/commands/repo-map-internal.ts`
- `src/core/repo-map`
- `test/unit/core/repo-map`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +23 / -0 |
| `NOTICE` | modified | +7 / -0 |
| `README.md` | modified | +29 / -29 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +15 / -0 |
| `docs/HARNESS_RESEARCH.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +2 / -2 |
| `docs/UPSTREAM_MAPPING.md` | modified | +1 / -0 |
| `package.json` | modified | +3 / -1 |
| `pnpm-lock.yaml` | modified | +21 / -0 |
| `scripts/audit/adapters/claude.mjs` | modified | +15 / -2 |
| `scripts/audit/catalog.mjs` | modified | +8 / -1 |
| `scripts/audit/common.mjs` | modified | +6 / -0 |
| `scripts/audit/metrics.mjs` | modified | +2 / -1 |
| `scripts/audit/metrics/navigation.mjs` | modified | +29 / -5 |
| `scripts/audit/rates.mjs` | modified | +4 / -0 |
| `scripts/audit/search-shape.mjs` | added | - |
| `scripts/pack-check.mjs` | modified | +8 / -1 |
| `scripts/smoke-tarball.mjs` | modified | +28 / -1 |
| `src/commands/repo-map-internal.ts` | modified | +3 / -1 |
| `src/core/config/config-schema.ts` | modified | +14 / -1 |
| `src/core/repo-map/extract-symbols.ts` | modified | +14 / -4 |
| `src/core/repo-map/extract.ts` | modified | +11 / -3 |
| `src/core/repo-map/outline-brace.ts` | added | - |
| `src/core/repo-map/outline-helpers.ts` | modified | +2 / -0 |
| `src/core/repo-map/outline.ts` | modified | +6 / -145 |
| `src/core/repo-map/service.ts` | modified | +6 / -0 |
| `src/core/repo-map/store.ts` | modified | +4 / -4 |
| `src/core/repo-map/tree-sitter/grammar-loader.ts` | added | - |
| `src/core/repo-map/tree-sitter/language-tables.ts` | added | - |
| `src/core/repo-map/tree-sitter/parser-registry.ts` | added | - |
| `src/core/repo-map/tree-sitter/tree-symbols.ts` | added | - |
| `src/core/repo-map/types.ts` | modified | +1 / -1 |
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
| `test/README.md` | modified | +1 / -0 |
| `test/integration/scenarios/repo-map-tree-sitter.test.ts` | added | - |

_(16 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Sau khi dựng lại cache, file .rs có bản ghi với language rust, kind source và identifiers gồm tên struct, enum, trait, hàm, hằng và alias khai báo trong file.
- [x] `ac-2` (met): harnix repo-map --query <tên hàm Rust> trả về file .rs kèm matchedSymbols, và --refs <tên> trả về dòng khai báo cùng các chỗ dùng trong file Rust khác.
- [x] `ac-3` (met): Cache có extractorVersion mới: cache cũ được báo là cũ và dựng lại đúng một lần với freshness refreshed; schemaVersion vẫn là 1 và validator vẫn nhận mọi bản ghi cũ.
- [x] `ac-4` (met): Cache không chứa thân mã nguồn, literal hay dòng giống secret; số tên mỗi file vẫn nằm trong repoMapRecordLimits; thứ tự bản ghi và dấu vân tay deterministic giữa hai lần dựng.
- [x] `ac-5` (met): Hook và các đường không gọi harnix repo-map không nạp WASM; khi thiếu grammar, refresh vẫn thành công và bản ghi C# dùng identifiers của regex.

## Required checks

- [x] `check-2` (focused): Test repo-map (không gồm test git môi trường) — pass (2026-12-10 16:02:24 +07:00)
- [x] `check-suite` (full): Bộ test đầy đủ — pass (2026-12-10 16:01:24 +07:00)

## Decisions

- **dec-d1-tree-sitter** — D1: tên khai báo Rust trong cache đọc bằng tree-sitter ở bước refresh (prepareSymbolExtraction cho rs), rơi về regex khi thiếu grammar; cache lưu cùng một danh sách tên bất kể nguồn.
  - _Why:_ Người dùng chọn D1b ngày 2026-12-10; nhất quán với --outline.
- **dec-d2-csharp-deferred** — D2: chưa đưa tên C# từ tree-sitter vào identifiers của cache trong task này (mặc định đề xuất, người dùng chưa phản đối); đo trước khi đổi.
  - _Why:_ Regex đã phủ 92,7% method C#.

## Residual risks

- **risk-cache-upgrade-paths** (low) — Residual: cache version 2 đọc ở workspace member (repo-map --workspace) báo invalid không kèm hint và verify-plan ghi đè cache version cao hơn bằng version 3; cả hai là hành vi có sẵn với mọi lần nâng extractorVersion, sửa bằng harnix repo-map --refresh. Cache dựng không có grammar (CI) có thể khác cache có grammar ở vài tên Rust (comment, lifetime); không ảnh hưởng dấu vân tay hay freshness.

## Evidence

- `check-1` — fail (2026-12-10 16:01:58 +07:00): pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios — exit 1 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-10 16:01:24 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- skipped (2026-12-10 16:02:15 +07:00): Task contract revised at persisted replan: Người dùng ủy quyền 2026-12-10: check-1 đỏ hai lần do test môi trường status-workspace (sh.exe Git Bash lỗi); check mới loại test đó, chỉ chạy test repo-map.
- `check-2` — pass (2026-12-10 16:02:24 +07:00): pnpm exec vitest run test/unit/core/repo-map test/migration/repo-map-extractor-v2.test.ts test/integration/scenarios/repo-map-tree-sitter.test.ts test/workflow/architecture.test.ts — exit 0
