# Implementation Plan: Phục hồi trạng thái khi con trỏ hoặc config hỏng

## Execution Slices

- [x] [chk-pointer] Slice 1: RED rồi GREEN: `src/core/doctor/project-tasks.ts` đánh dấu `active-pointer-missing-task` là sửa được; bước `--fix` xóa con trỏ dưới khóa workflow, đọc lại con trỏ ngay trước khi xóa để không xóa con trỏ vừa được ghi đúng
- [x] [chk-pointer] Slice 2: RED rồi GREEN: `task-pause.ts`, `task-resume.ts`, đường nạp task active và lỗi `Task ID is unsafe` của con trỏ cùng dùng một thông báo nêu `harnix doctor --fix`
- [x] [chk-config] Slice 3: RED rồi GREEN: lối vào chung của `harnix workflow` đọc config một lần và từ chối khi file có mà không hợp lệ; `readProjectTimezone` giữ fallback cho hook
- [x] [chk-breaker] Slice 4: RED rồi GREEN: `src/core/workflow/preflight.ts` tính digest hiện tại khi xét `verificationRetryDisposition` (chỉ với check đang có hai lần đỏ, để preflight vẫn nhanh) và thêm hướng dẫn khi `stop`
- [x] [chk-breaker] Slice 5: RED rồi GREEN: câu chữ trong `src/core/workflow/retry-guard.ts`, `src/core/workflow/run-checks.ts`, `src/commands/workflow-error-hints.ts` và skill `harnix-debug` nêu một vòng khi người dùng nói làm tiếp, và chỉ reset khi người dùng nói rõ; sau khi epic xong chạy lại A4 trên bốn nền tảng
- [x] [chk-gates] Slice 6: Cập nhật `docs/HARNIX_WORKFLOW.md` (mục khôi phục `.active`), `docs/HARNIX_PRD.md`, CHANGELOG và `pnpm version:sync 3.1.0-dev.1`
- [x] [check-suite] Slice 7: Chạy toàn bộ suite

## Patterns to Mirror
- `src/core/doctor/layout-finding.ts` (finding sửa được bằng `--fix`) và `src/core/doctor/restore-artifacts.ts` (bước sửa có ghi lỗi)

## NOT Building
- Không sửa, xóa hay đoán lại nội dung `task.json` hỏng
- Không tự phục hồi trong `status`, `pause`, `resume` hay `--init`: vẫn fail closed cho tới khi có lệnh sửa tường minh
- Không đổi hook `context` (vẫn im lặng khi lỗi)

## Guardrails & Invariants
- Test tái hiện phải đỏ trên 3.0.0 trước khi sửa.
- Không regenerate golden để làm test xanh, trừ chuỗi thông báo mới có chủ đích.
- Quyết định: Đường sửa con trỏ hỏng là `harnix doctor --fix`, chỉ xóa con trỏ và không đụng task.json. Mọi thông báo và bảng điểm doctor hiện đã chỉ về doctor; thêm cờ --force cho pause sẽ tạo đường thứ hai.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-pointer | `pnpm exec vitest run test/unit/core/doctor test/unit/core/tasks test/integration/commands/pause.test.ts test/integration/commands/resume.test.ts` | focused |
| ac-2 | chk-pointer | `pnpm exec vitest run test/unit/core/doctor test/unit/core/tasks test/integration/commands/pause.test.ts test/integration/commands/resume.test.ts` | focused |
| ac-3 | chk-pointer | `pnpm exec vitest run test/unit/core/doctor test/unit/core/tasks test/integration/commands/pause.test.ts test/integration/commands/resume.test.ts` | focused |
| ac-4 | chk-config | `pnpm exec vitest run test/unit/core/config test/unit/core/workflow/preflight.test.ts test/integration/commands/workflow-command.test.ts` | focused |
| ac-5 | chk-gates | `pnpm test:gates` | focused |
| ac-6 | chk-breaker | `pnpm exec vitest run test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/completion.test.ts test/unit/core/workflow/retry-guard.test.ts test/workflow/reference-rules.test.ts` | focused |
| ac-7 | chk-breaker | `pnpm exec vitest run test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/completion.test.ts test/unit/core/workflow/retry-guard.test.ts test/workflow/reference-rules.test.ts` | focused |
| tất cả | check-suite | `pnpm run test` | full |
| tất cả | chk-types | `pnpm run typecheck` | full |
| tất cả | chk-lint | `pnpm run lint` | full |
