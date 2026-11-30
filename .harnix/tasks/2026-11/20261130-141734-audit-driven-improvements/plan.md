# Implementation Plan: Cải tiến Harnix từ số liệu audit agent

## Execution Slices

### Slice 1: Implementation & Verification
- [ ] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`)
- [ ] [chk-improve-focused] hint và finding doctor (Lệnh: `pnpm vitest run test/unit/core/doctor test/integration/commands`)
- [ ] [chk-improve-gates] cổng hợp đồng và tài liệu (Lệnh: `pnpm test:gates`)

## Guardrails & Invariants
- Duy trì tính tương thích ngược 100% (Backward Compatibility).
- Tuân thủ các quy ước kiến trúc và giới hạn của dự án (AGENTS.md, .harnix/spec/guides/).

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
| ac-2, ac-3 | chk-improve-focused | `pnpm vitest run test/unit/core/doctor test/integration/commands` | focused |
| ac-1, ac-4 | chk-improve-gates | `pnpm test:gates` | focused |
