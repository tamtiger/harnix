# Implementation Plan: Learning: tín hiệu chất lượng và gợi ý từ lịch sử git

## Execution Slices

### Slice 1: Implementation & Verification
- [x] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`)
- [x] [chk-learning-unit] Test vòng đời learning: promote, capture, bộ đếm, finding doctor (Lệnh: `pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/unit/core/doctor/learned-rule-contradicted-finding.test.ts test/workflow/doctor-finding-fixtures-project.test.ts`)
- [x] [chk-suggest-unit] Test khai thác lịch sử git, co-change, gợi ý skill và hợp đồng CLI (Lệnh: `pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/workflow/cli-contract.test.ts test/workflow/action-checklist.test.ts`)
- [x] [chk-gates] Các test hợp đồng nhanh: tài liệu, kiến trúc, trần dòng, mã doctor (Lệnh: `pnpm test:gates`)

## Guardrails & Invariants
- Duy trì tính tương thích ngược 100% (Backward Compatibility).
- Tuân thủ các quy ước kiến trúc và giới hạn của dự án (AGENTS.md, .harnix/spec/guides/).

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7, ac-8, ac-9 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4 | chk-learning-unit | `pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/unit/core/doctor/learned-rule-contradicted-finding.test.ts test/workflow/doctor-finding-fixtures-project.test.ts` | focused |
| ac-5, ac-6, ac-7, ac-8 | chk-suggest-unit | `pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/workflow/cli-contract.test.ts test/workflow/action-checklist.test.ts` | focused |
| ac-9 | chk-gates | `pnpm test:gates` | focused |
