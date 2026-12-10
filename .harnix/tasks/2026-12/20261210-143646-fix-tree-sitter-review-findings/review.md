# Sửa lỗi tree-sitter C# và Rust sau review epic

- **ID:** 20261210-143646-fix-tree-sitter-review-findings
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-10 14:36:46 +07:00
- **Updated:** 2026-12-10 14:56:33 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 2/2 passed |
| Residual risks | 1 | risk-audit-flag-gaps: low |

## Goal

Đóng các lỗi tìm ra khi review epic repo-map: method C# trong #if bị mất, cây lỗi cú pháp không rơi về regex, --tests/--impact và --outline Tên.Có.Dấu.Chấm không dùng tree-sitter, harnix init lỗi với repo Rust, phân loại hình dạng lệnh audit.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +17 / -0 |
| `NOTICE` | modified | +7 / -0 |
| `README.md` | modified | +29 / -29 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +15 / -0 |
| `docs/HARNESS_RESEARCH.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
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
| `test/unit/core/config/config-schema.test.ts` | modified | +23 / -0 |
| `test/unit/core/repo-map/outline-brace.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/grammar-loader.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/language-tables.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/parser-registry.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/tree-symbols.test.ts` | added | - |

_(4 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Method và type nằm trong khối #if/#else/#elif của C# được tree-sitter trả về như regex (name, kind, startLine).
- [x] `ac-2` (met): Một cây cú pháp có lỗi (hasError) khiến extractor rơi về regex thay vì trả kết quả thiếu; file hợp lệ vẫn dùng cây.
- [x] `ac-3` (met): --tests, --impact và --outline với tên kiểu (kể cả tên có dấu chấm) dùng cùng backend tree-sitter như --outline <path>, cho cùng kết quả cho cùng một kiểu C# hoặc Rust.
- [x] `ac-4` (met): harnix init và update chạy thành công trên repo chứa file .rs và nhận ra ngôn ngữ rust trong config.
- [x] `ac-5` (met): Audit phân loại đúng hình dạng cho rg/grep có cờ nhận giá trị (-g, -t, -A) và không đếm Glob vào mẫu số của symbolSearchShare.

## Required checks

- [x] `check-1` (focused): Kiểm chứng: Sửa lỗi tree-sitter C# và Rust sau review epic — pass (2026-12-10 14:53:58 +07:00)
- [x] `check-suite` (full): Bộ test đầy đủ — pass (2026-12-10 14:56:24 +07:00)

## Residual risks

- **risk-audit-flag-gaps** (low) — Residual: audit shapeOfCommand chưa biết cờ PowerShell có giá trị (-Include, -Context) và tên kiểu có đuôi .cs/.rs chỉ nạp một grammar; chỉ lệch nhãn đếm hoặc dùng regex, không sai kết quả.

## Evidence

- `check-1` — pass (2026-12-10 14:53:58 +07:00): pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-tree-sitter.test.ts test/workflow/audit test/unit/core/config — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-10 14:56:24 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
