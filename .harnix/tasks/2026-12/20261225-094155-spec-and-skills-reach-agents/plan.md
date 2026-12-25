# Implementation Plan: Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task

## Execution Slices

- [ ] [chk-context] Slice 1: RED rồi GREEN: `src/commands/internal-context.ts`, nhánh `if (!active)`, thêm khối chỉ đường lấy từ guide đã chọn, skill dự án và `loadLearnedSpecBlock` với danh sách đường dẫn rỗng (ac-1); vẫn chỉ đọc, có trần, khử trùng lặp trong phiên
- [ ] [chk-context] Slice 2: RED rồi GREEN: `src/core/context/effective-context.ts` nêu skill dự án khi có task (ac-2)
- [ ] [chk-learned] Slice 3: RED rồi GREEN: `renderLearnedBlock` trong `src/core/journal/learned-blocks.ts` có nhãn riêng cho luật đã duyệt, tách khỏi `promotionProposal`; test đọc cả khối cũ lẫn mới (ac-3)
- [ ] [chk-suggest] Slice 4: RED rồi GREEN: một bảng từ khóa Việt và Anh dùng chung cho `src/commands/skills-suggest.ts` và `suggestTechniques` trong `src/core/workflow/preflight.ts`; test là bộ 18 câu cùng 4 câu không liên quan (ac-5)
- [ ] [chk-suggest] Slice 5: RED rồi GREEN: `src/core/workflow/init-task.ts` in gợi ý skill ngay sau `--init` (ac-4); `run-summary` bỏ dòng có số lỗi bằng 0 (ac-7)
- [ ] [chk-planning] Slice 6: RED rồi GREEN: `preserveObligations` trong `src/core/workflow/obligations.ts` chỉ khóa check đã pass và tiêu chí của nó khi còn ở planning, dùng lại `preserveProvenObligations`; sửa câu gợi ý đang trỏ vòng (ac-6)
- [ ] [chk-gates] Slice 7: Đồng bộ `docs/HARNIX_WORKFLOW.md`, `docs/HARNIX_PRD.md`, `docs/MAINTAINER_REFERENCE.md`, `AGENTS.md`, CHANGELOG và `pnpm version:sync 3.1.0-dev.3`; sau đó chạy lại S1 trên Haiku 3 lần, Sonnet, Kiro, OpenCode và Antigravity mỗi nền tảng 1 lần (ac-8)
- [ ] [check-suite] Slice 8: Chạy toàn bộ suite

## Patterns to Mirror
- `KNOWLEDGE_TIP` trong `src/core/context/effective-context.ts`: một dòng cố định chỉ hiện khi kho có dữ liệu.

## NOT Building
- Không ép việc nhỏ phải tạo task
- Không chép nội dung guide vào khối luôn nạp
- Không thêm skill hay reference mới
- Không xóa reference ít dùng trong đợt này: chỉ ghi danh sách vào báo cáo

## Guardrails & Invariants
- Test tái hiện phải đỏ trước khi sửa.
- Đo lại thật sau khi sửa và báo số đúng như đo được, kể cả khi không tăng.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-context | `pnpm exec vitest run test/unit/core/context test/unit/commands/internal-context.test.ts test/workflow/internal-context-hooks.test.ts test/workflow/internal-context-knowledge.test.ts` | focused |
| ac-2 | chk-context | `pnpm exec vitest run test/unit/core/context test/unit/commands/internal-context.test.ts test/workflow/internal-context-hooks.test.ts test/workflow/internal-context-knowledge.test.ts` | focused |
| ac-3 | chk-learned | `pnpm exec vitest run test/unit/core/journal/learned-blocks.test.ts test/unit/core/journal/learned-promote.test.ts test/unit/core/journal/learned-spec.test.ts` | focused |
| ac-4 | chk-suggest | `pnpm exec vitest run test/unit/commands/skills-suggest.test.ts test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/init-task.test.ts test/unit/core/tools` | focused |
| ac-5 | chk-suggest | `pnpm exec vitest run test/unit/commands/skills-suggest.test.ts test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/init-task.test.ts test/unit/core/tools` | focused |
| ac-6 | chk-planning | `pnpm exec vitest run test/unit/core/workflow/obligations.test.ts test/unit/core/workflow/save.test.ts test/unit/core/workflow/run-check.test.ts` | focused |
| ac-7 | chk-suggest | `pnpm exec vitest run test/unit/commands/skills-suggest.test.ts test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/init-task.test.ts test/unit/core/tools` | focused |
| ac-8 | chk-gates | `pnpm test:gates` | focused |
| tất cả | check-suite | `pnpm run test` | full |
| tất cả | chk-types | `pnpm run typecheck` | full |
| tất cả | chk-lint | `pnpm run lint` | full |
