# Implementation Plan: Gói chất lượng review, debug và lập kế hoạch trong skill

## Execution Slices

### Slice 1: Implementation & Verification
- [ ] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`)
- [ ] [chk-skill-wording] Test khóa nội dung và đăng ký của các reference skill mới và sửa (Lệnh: `pnpm vitest run test/workflow/agentkit-reference-wording.test.ts test/workflow/review-verify-wording.test.ts test/workflow/reasoning-references.test.ts test/workflow/skill-reference-audit.test.ts test/unit/skills/catalog.test.ts`)
- [ ] [chk-scaffold] Test mẫu plan.md và scaffold-docs (Lệnh: `pnpm vitest run test/unit/core/workflow/artifact-templates.test.ts test/unit/core/workflow/scaffold-docs.test.ts test/workflow/scaffold-docs-exercise.test.ts`)
- [ ] [chk-gates] Các test hợp đồng nhanh: ngân sách token, tài liệu, nguồn skill, định tuyến (Lệnh: `pnpm test:gates`)

## Guardrails & Invariants
- Duy trì tính tương thích ngược 100% (Backward Compatibility).
- Tuân thủ các quy ước kiến trúc và giới hạn của dự án (AGENTS.md, .harnix/spec/guides/).

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7, ac-8 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | chk-skill-wording | `pnpm vitest run test/workflow/agentkit-reference-wording.test.ts test/workflow/review-verify-wording.test.ts test/workflow/reasoning-references.test.ts test/workflow/skill-reference-audit.test.ts test/unit/skills/catalog.test.ts` | focused |
| ac-7 | chk-scaffold | `pnpm vitest run test/unit/core/workflow/artifact-templates.test.ts test/unit/core/workflow/scaffold-docs.test.ts test/workflow/scaffold-docs-exercise.test.ts` | focused |
| ac-8 | chk-gates | `pnpm test:gates` | focused |
