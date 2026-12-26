# Implementation Plan: Agent tự tìm ra tool phù hợp ở mọi nền tảng

## Execution Slices

- [x] [chk-exercise] Slice 1 (ac-9, ac-13): Đo nền trên bản trước khi sửa: 3 yêu cầu research, 3 kịch bản cần tool (log test dài, file xlsx, trang cần chụp) và 2 kịch bản không cần, trên Claude Haiku, Kiro, OpenCode; lưu `research/`
- [x] [chk-guide] Slice 2 (ac-1, ac-2, ac-7): RED rồi GREEN: dòng gợi ý tĩnh cạnh `REPO_MAP_TIP` trong `src/core/context/effective-context.ts`; câu ngắn trong `activation.ts`, rút chữ tương đương; ví dụ cho mọi tool
- [x] [chk-suggest] Slice 3 (ac-3, ac-4, ac-8): RED rồi GREEN: mỗi tool khai báo cụm tình huống Việt và Anh trong registry; `skills-suggest.ts` xếp hạng cùng skill; hint cho tên tool lạ dùng cùng dữ liệu
- [x] [chk-guide] Slice 4 (ac-10, ac-12): RED rồi GREEN: câu nhắc trong `activation.ts` và `harnix-plan`; thêm reference `broad-survey` cho `harnix-research` (phỏng theo skill deep-research của demolab, viết lại, ghi nguồn), kèm mẫu giao việc cho subagent có bước tìm bằng chứng ngược; trong trần token
- [x] [chk-suggest] Slice 5 (ac-11): RED rồi GREEN: cụm từ tiếng Việt cho `harnix-research` trong gợi ý, không thêm từ vào mô tả skill
- [x] [chk-hook] Slice 6 (ac-5, ac-6): RED rồi GREEN: gợi ý `run-summary` và chống lặp theo phiên. Trước khi viết, đo tỷ lệ nhắc sai của mẫu lệnh trên số đếm đã có
- [x] [chk-exercise] Slice 7 (ac-9, ac-13): Build, cài khi người dùng cho phép, đo lại cùng kịch bản; so với nền
- [x] [check-suite] Slice 8 (ac-1 đến ac-13): Cập nhật README, AGENTS.md, PRD, `docs/HARNIX_WORKFLOW.md`; `pnpm version:sync 3.2.0 --fold-dev`; chạy suite, lint, typecheck rồi `pnpm release:check`

## NOT Building

- Không nâng trần token nào
- Không thêm từ vào mô tả skill để đạt điểm định tuyến
- Không chặn lệnh nào; mọi gợi ý chỉ là thông tin
- Không ép dùng `guard` hay `redact`: chưa có bằng chứng agent gây hại vì thiếu chúng

## Guardrails & Invariants

- Phiên bản của member này: 3.2.0, chỉ tăng một lần.
- Mọi file `src/` tối đa 300 dòng mã; lệnh con chỉ qua `src/utils/tool-process.ts`.
- Không commit khi chưa được duyệt.

## Verification Matrix

| Criterion | Check ID | Command |
|---|---|---|
| ac-1 | chk-guide | pnpm exec vitest run test/workflow test/unit/core/context test/unit/core/tools/help.test.ts |
| ac-2 | chk-guide | pnpm exec vitest run test/workflow test/unit/core/context test/unit/core/tools/help.test.ts |
| ac-3 | chk-suggest | pnpm exec vitest run test/unit/commands test/unit/core/tools/registry.test.ts test/workflow/skill-routing.test.ts |
| ac-4 | chk-suggest | pnpm exec vitest run test/unit/commands test/unit/core/tools/registry.test.ts test/workflow/skill-routing.test.ts |
| ac-5 | chk-hook | pnpm exec vitest run test/unit/commands test/platform |
| ac-6 | chk-hook | pnpm exec vitest run test/unit/commands test/platform |
| ac-7 | chk-guide | pnpm exec vitest run test/workflow test/unit/core/context test/unit/core/tools/help.test.ts |
| ac-8 | chk-suggest | pnpm exec vitest run test/unit/commands test/unit/core/tools/registry.test.ts test/workflow/skill-routing.test.ts |
| ac-9 | chk-exercise | chạy agent thật, ghi bằng --evidence |
| ac-10 | chk-guide | như trên |
| ac-11 | chk-suggest | như trên |
| ac-12 | chk-guide | như trên |
| ac-13 | chk-exercise | như trên |
| tất cả | check-suite, chk-lint, chk-types | `pnpm run test`, `pnpm run lint`, `pnpm run typecheck` |
