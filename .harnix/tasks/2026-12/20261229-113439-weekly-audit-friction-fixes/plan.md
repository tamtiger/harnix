# Implementation Plan

## Execution Slices
- [x] [check-args] ac-1: viết test đỏ trong `test/unit/core/tools/args.test.ts` (không có `--`: cờ harnix đứng trước lệnh con được tách; từ token đầu tiên của lệnh con trở đi, mọi token thuộc lệnh con; có `--` giữ nguyên; tool không khai `-- <exe>` giữ nguyên), thêm ca `find-polluter` thiếu `--` trả hint, ca không có lệnh con và ca tuỳ chọn thiếu giá trị; rồi sửa `src/core/tools/args.ts`. Thử lại bằng tay qua shim PowerShell.
- [x] [check-refs] ac-3: test đỏ trong `test/integration/scenarios/repo-map-workspace.test.ts` và `test/unit/cli-helpers.test.ts`, rồi cho `--refs` đi với `--workspace` (`src/cli-helpers.ts`, `src/commands/repo-map-internal.ts`, `src/core/repo-map/workspace.ts`), cập nhật hint; test cả workspace không có member, member chưa có index, `--limit` và đầu ra `--refs` thường không đổi.
- [x] [check-flags] ac-4, ac-5, ac-6, ac-7: test đỏ cho từng hành vi trong `test/integration/commands/workflow-flags.test.ts` rồi sửa. ac-5 đi đủ danh sách nơi phải cập nhật khi thêm cờ workflow trong AGENTS.md (gồm golden, hai tài liệu workflow, `scripts/audit/catalog.mjs`).
- [x] [check-audit] ac-8: test đỏ trong `test/workflow/audit` rồi sửa `scripts/audit/metrics/cli.mjs`; ghi vào `docs/AGENT_USAGE_AUDIT.md` rằng số failures từ nay không so thẳng với mốc cũ.
- [x] [check-hint] ac-9: test đỏ chạy đúng lệnh trong gợi ý trên repo tạm, rồi sửa `src/commands/workflow-error-hints.ts`.
- [x] [check-repomap] ac-10, ac-11: test đỏ trong `test/unit/core/repo-map`, rồi sửa hint ở `src/core/repo-map/service.ts` và chỗ dựng kết quả query; chỉ thêm hint, không đổi status.
- [x] [check-nudge] ac-12: test đỏ trong `test/unit/commands`, rồi thêm danh sách từ bỏ qua cạnh `symbolOf` ở `src/commands/pretool-hint.ts`.
- [x] [check-doctor] ac-13: test đỏ với home giả trong `test/unit/core/doctor`, rồi sửa `src/core/doctor/global-inspect.ts`.
- [x] [check-gates] Đồng bộ README.md, template platform và skill nói về `repo-map --workspace` hoặc `run-summary`; `pnpm version:sync 3.3.9 --kind fixed`; `pnpm selfhost:sync` nếu template workflow đổi.
- [x] [check-lint] Chạy lint.
- [x] [check-types] Chạy typecheck.
- [x] [check-suite] Chạy toàn bộ test.

## Patterns to Mirror
- `src/commands/workflow-command.ts`: cách xử lý shim bỏ `--` bằng pass-through.
- `queryWorkspaceRepoMap` trong `src/core/repo-map/workspace.ts`: cách gộp kết quả nhiều project.

## NOT Building
- Gate mới cho review, baseline hay commit; lệnh mới.

## Rủi ro và hoàn tác
- ac-1: phân tách sai làm cờ của harnix bị coi là của lệnh con, hoặc ngược lại; test phải có cả `--tail 5 <cmd> --tail 9`. Hoàn tác: revert một commit.
- ac-3: đọc ngoài thư mục project; chỉ dùng danh sách member đã được kiểm đường dẫn.

## Đo lại sau 1-2 tuần
Chạy lại audit với `--since` ngày phát hành: lỗi `run-summary` trong transcript bằng 0; theo dõi `failures`, `repoMapShare`, `subagentPromptHasRepoMap`, `truncatedLoads`.

## Verification Matrix
| Criterion | Check ID |
|---|---|
| ac-1 | check-args, check-suite, check-gates, check-lint, check-types |
| ac-4 | check-flags, check-suite, check-gates, check-lint, check-types |
| ac-5 | check-flags, check-suite, check-gates, check-lint, check-types |
| ac-6 | check-flags, check-suite, check-gates, check-lint, check-types |
| ac-7 | check-flags, check-suite, check-gates, check-lint, check-types |
| ac-8 | check-audit, check-suite, check-gates, check-lint, check-types |
| ac-9 | check-hint, check-suite |
| ac-10, ac-11 | check-repomap, check-suite |
| ac-12 | check-nudge, check-suite |
| ac-13 | check-doctor, check-suite |
| ac-3 | check-refs, check-suite, check-gates, check-lint, check-types |
