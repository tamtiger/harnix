# Implementation Plan: Advisory chuyển trạng thái và khởi tạo epic với member Full

## Execution Slices

### Slice 1: Implementation & Verification
- [ ] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`)
- [ ] [chk-advisories-unit] Test advisory cỡ diff, lý do bỏ qua và từ mơ hồ cùng các advisory hiện có (Lệnh: `pnpm vitest run test/unit/core/workflow/diff-size-advisory.test.ts test/unit/core/workflow/vague-criteria-advisory.test.ts test/unit/core/workflow/transition-advisories.test.ts test/unit/core/workflow/git-advisories.test.ts test/workflow/advisories-exercise.test.ts`)
- [ ] [chk-gates] Các test hợp đồng nhanh: kiến trúc, tài liệu, golden, ngân sách (Lệnh: `pnpm test:gates`)

## Guardrails & Invariants
- Duy trì tính tương thích ngược 100% (Backward Compatibility).
- Tuân thủ các quy ước kiến trúc và giới hạn của dự án (AGENTS.md, .harnix/spec/guides/).

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-7 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3 | chk-advisories-unit | `pnpm vitest run test/unit/core/workflow/diff-size-advisory.test.ts test/unit/core/workflow/vague-criteria-advisory.test.ts test/unit/core/workflow/transition-advisories.test.ts test/unit/core/workflow/git-advisories.test.ts test/workflow/advisories-exercise.test.ts` | focused |
| ac-7 | chk-gates | `pnpm test:gates` | focused |
