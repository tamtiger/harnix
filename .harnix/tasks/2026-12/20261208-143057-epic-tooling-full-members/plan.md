# Implementation Plan: Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp

## Execution Slices

Thứ tự: RED (viết test hỏng) rồi GREEN, mỗi slice chạy test hẹp trước.

- [x] [chk-epic-init-unit] Slice 1 `--init-epic --mode`: `InitEpicOptions.mode` chuyển cho `prepareInitTask` (đã kiểm giá trị), handler `initEpic` truyền `flags.mode`, `--mode` thuộc `init` và `initEpic` trong `workflow-flag-owners.ts`; test trong `init-epic.test.ts` và `epic.test.ts` (Full tạo `prd.md`/`plan.md` cho member đầu, thiếu cờ vẫn Lite, giá trị sai có hint nêu `lite` và `full`).
- [x] [chk-epic-init-unit] Slice 2 `--set-mode`: module mới `src/core/workflow/set-mode.ts` (`setModeWorkflow`, chỉ `planning`, no-op kèm `notice:`, hạ Full bị từ chối, id sai liệt kê id hợp lệ qua `--task`); thêm action `setMode` vào `actions.ts`, option vào `workflow-command.ts`, `setMode` vào `WorkflowFlags`, `EDIT_ACTIONS` và hint của `--task`, handler trong `workflow-lifecycle-handlers.ts`, mô tả trong `schema.ts`, export trong `index.ts`.
- [x] [chk-epic-init-unit] Slice 3 cảnh báo gộp: `EpicMemberRequiredCheck.scope` tùy chọn (điền trong `members.ts`), `epicMergeAdvisories` chỉ tính member Lite và bỏ qua check phạm vi full; module mới `src/core/workflow/epic-init-advisory.ts` dựng `EpicMember[]` từ các task vừa chuẩn bị, gọi `epicMergeAdvisories` và thêm dòng hướng dẫn `--mode full` / `--set-mode full` khi từ 3 member trở lên mà mọi member là Lite; `initEpicWorkflow` trả `advisories` và handler in `notice:` rồi bỏ trường khỏi JSON.
- [x] [chk-gates] Slice 4 hợp đồng và tài liệu: golden snapshot chỉ thêm chuỗi mới (`HARNIX_UPDATE_GOLDEN=1` cho đúng chuỗi), `workflow.md` cookbook và `harnix-plan --reference epic` nêu `--mode full` và `--set-mode`, `pnpm selfhost:sync`, AGENTS.md, PRD, workflow, `pnpm version:sync 2.43.0-dev.1 --kind fixed`, CHANGELOG.
- [x] [check-suite] Slice 5 chạy toàn bộ `pnpm run test` rồi `pnpm lint` và `pnpm typecheck`.

## Guardrails & Invariants
- Không cờ thì `--init-epic` vẫn tạo member Lite như hiện nay (tương thích ngược).
- `workflow-handlers.ts` đã 300 dòng và `workflow-flags.ts` 296 dòng: handler mới nằm trong `workflow-lifecycle-handlers.ts`, logic ở module core mới.
- Advisory không đổi kết quả JSON, exit code hay bản ghi; `notice:` chỉ ra stderr.
- Không chạm file người dùng ngoài phạm vi; không commit.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3 | chk-epic-init-unit | `pnpm vitest run test/unit/core/workflow/init-epic.test.ts test/unit/core/workflow/epic-merge-advisory.test.ts test/unit/core/workflow/actions.test.ts test/integration/commands/epic.test.ts test/workflow/cli-contract.test.ts test/workflow/action-checklist.test.ts` | focused |
| ac-4 | chk-gates | `pnpm test:gates` | focused |
