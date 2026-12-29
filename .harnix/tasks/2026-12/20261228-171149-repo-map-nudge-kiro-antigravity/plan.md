# Execution Slices

- [x] [chk-hint] Slice 1: xác minh giả định và nhận diện `git grep` qua PowerShell (ac-3).
- [x] [chk-hook] Slice 2: xử lý `PostToolUse` cho Kiro, im lặng khi không áp dụng (ac-1, ac-4).
- [x] [chk-hook] Slice 3: marker và inject qua `PreInvocation` cho Antigravity (ac-2, ac-4).
- [x] [chk-hook] Slice 4: đổi tip thành câu mệnh lệnh (ac-5).
- [x] [chk-platform] Slice 5: thêm hook vào hai configurator và đường nâng cấp (ac-6).
- [x] [chk-gates] Slice 6: tài liệu, facts, self-host, version 3.3.8 (ac-7).
- [x] [chk-typecheck] Slice 7: typecheck, lint, suite, review.

## Slice 1

- Chạy lại probe trong thư mục tạm, ép gọi tool grep gốc trên Kiro và Antigravity, ghi tên tool và key chứa pattern vào fixture.
- RED trong `test/unit/commands/pretool-hint.test.ts`: `git grep <symbol>` qua PowerShell, và lệnh `Select-String -Path (Get-ChildItem -Recurse ...) -Pattern '<symbol>'` mà Kiro đã sinh.
- GREEN trong `src/commands/pretool-hint.ts`: `powershellSymbol` xét thêm đoạn `git grep`.

## Slice 2

- RED trong `test/unit/commands/internal-context-cli.test.ts`: payload Kiro `PostToolUse` với `execute_pwsh`, `execute_bash`, `grep_search` in ra JSON `hookSpecificOutput.additionalContext`; lần hai cùng `session_id` không in gì.
- Ca im lặng: tìm chữ thường, ngoài project Harnix, stdin hỏng, cache lỗi.
- GREEN: module thuần mới chuẩn hóa event của hai nền tảng về tên tool và lệnh, tái dùng bộ nhận diện hiện có. `PostToolUse` không bao giờ rơi xuống nhánh render context.
- Lời nhắc viết cho lần tìm kế tiếp, vì đến sau khi grep đã chạy.

## Slice 3

- RED: `PostToolUse` Antigravity (`toolCall.name`, `toolCall.args.CommandLine`, `conversationId`) ghi marker trong `.harnix/tmp/hint-cache/`, chỉ lưu loại nhắc; `PreInvocation` có `invocationNum` > 0 đọc marker, trả `injectSteps` một lần rồi đánh dấu đã gửi.
- GREEN trong `src/commands/internal-context.ts`: nhánh `contextFirstInvocationOnly` hiện trả payload rỗng cho lần gọi sau, đây là chỗ tiêu thụ marker.

## Slice 4

- Sửa `REPO_MAP_TIP` trong `src/core/context/effective-context.ts`; `instruction-budget` phải xanh, không sửa `token-budgets.json`.

## Slice 5

- RED trong `test/platform`: `kiroGlobalDesiredFiles` có thêm hook `PostToolUse` với matcher cho shell và `grep_search`; plugin Antigravity có thêm `PostToolUse`; `update --global` nâng file cũ chưa sửa, giữ file đã sửa, `uninstall --global` gỡ.
- GREEN: `src/configurators/kiro.ts`, `src/configurators/antigravity.ts`, `src/core/platform/registry.ts` nếu cần.
- Chạy tay `scripts/exercise-antigravity-hook.mjs` mở rộng cho `PostToolUse` từ plugin trong profile tạm, nếu đăng nhập được; nếu không thì ghi là chưa kiểm.

## Slice 6

- `src/core/platform/facts.ts` (bảng đã thử ở PRD), `AGENTS.md` (mô tả adapter Kiro và Antigravity), `docs/HARNIX_PRD.md`, `docs/IMPLEMENTATION_PLAN.md` phần hook protocol, `docs/MAINTAINER_REFERENCE.md`, `README.md` nếu nêu hook.
- `pnpm version:sync 3.3.8 --summary "..." --kind added`.

## Slice 7

- `pnpm run typecheck`, `pnpm run lint`, `pnpm run test`, `pnpm release:check`; review tuân thủ rồi chất lượng và bảo mật.

## Sau khi duyệt

- Implement, verify, commit và push `v2`.
- `harnix update --global` chỉ chạy khi người dùng cho phép; không chạy thì hook mới chưa có trên máy.
