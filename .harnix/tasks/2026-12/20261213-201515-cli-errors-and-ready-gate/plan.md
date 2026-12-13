# Implementation Plan: Thông điệp lỗi CLI tự chỉ cách sửa và cổng await rõ ràng

Thứ tự member trong epic `agent-experience-audit-fixes`: member 1 bump `2.46.0-dev.1`; member cuối (`browser-playwright-global`) đóng epic với `2.46.0 --fold-dev`.

## Execution Slices

Mỗi slice: RED (test tập trung thấy lỗi đúng lý do) rồi GREEN, chạy `harnix repo-map --refs` trước khi sửa, đọc `harnix skill harnix-implement --reference brownfield` trước khi sửa file có sẵn.

- [x] [chk-errors] Slice 1 (ac-1, ac-6): RED trong `test/integration/commands/workflow-flags.test.ts` cho lỗi `--task` với action không hỗ trợ và `--transition --task` không `--dry-run`; GREEN trong `src/commands/workflow-flags.ts` (khoảng :264) và `src/commands/workflow-flag-owners.ts` (danh sách action sinh từ `EDIT_ACTIONS`), thêm `Gợi ý:` ở cuối.
- [x] [chk-errors] Slice 2 (ac-2): RED trong `test/unit/core/workflow/evidence-flags.test.ts` (quét mọi nhánh ném lỗi digest trong `src`); GREEN trong `src/core/verification/input-digest.ts` (:135 và nhánh `assertInputDigestsFresh`) và/hoặc `src/commands/workflow-error-hints.ts` thêm hint.
- [x] [chk-errors] Slice 3 (ac-3): RED trong `test/integration/commands/workflow-handlers.test.ts` cho `--add-decision` và `--add-criterion` thiếu nhiều cờ; GREEN gom cờ thiếu trong `src/commands/workflow-flags.ts` (:225, :290) và `src/core/workflow/plan-edit.ts` (:199), kèm một ví dụ lệnh đầy đủ.
- [x] [chk-errors] Slice 4 (ac-4): RED trong test của `--remove-check` (task Full có `plan.md` còn `[chk-id]`); GREEN trong `src/core/workflow/remove-check.ts` thêm `notice:` (đọc `plan.md`/`prd.md`, không ghi), tách hàm đếm dòng nhắc id nếu vượt 300 dòng code.
- [x] [chk-errors] Slice 5 (ac-5): RED trong `test/unit/core/workflow/preflight.test.ts` (có `awaitHint` ở `ready/ready`, vắng ở các nextStage khác); GREEN trong `src/core/workflow/preflight.ts` (`stageOf` :255).
- [x] [chk-gates] Slice 6: chạy `pnpm run test:gates`; cập nhật `test/workflow/behavior-snapshot.golden.json` chỉ cho chuỗi mới (`HARNIX_UPDATE_GOLDEN=1`); `workflow --schema` mô tả `awaitHint`.
- [x] [chk-gates] Slice 7: đồng bộ tài liệu (`docs/HARNIX_WORKFLOW.md`, `docs/HARNIX_PRD.md` cho `awaitHint` và các hint mới; `AGENTS.md` nếu câu về preflight đổi; không đổi `workflow.md` template nên không cần `selfhost:sync`); bump `pnpm version:sync 2.46.0-dev.1 --kind changed --summary "..."`.
- [x] [check-static] Slice 8: `pnpm format` rồi `pnpm run lint` (prettier và eslint) và `pnpm typecheck` ngay sau mỗi lần sửa mã.
- [x] [check-suite] Slice 9: suite đầy đủ `pnpm run test`.

## Patterns to Mirror
- `src/commands/workflow-flags.ts` (`SET_PATHS_HINT`, :193): hint inline `Gợi ý:` ở cuối thông điệp; bám cấu trúc này, không thêm bảng hint mới.
- `src/core/workflow/skill-hints.ts`: advisory chỉ thông tin, không đổi `valid` hay TaskRecord (mẫu cho `notice:` của slice 4).

## NOT Building
- Không đổi thông điệp `--set-paths` (đã có hint đúng).
- Không thêm stamp/xác nhận cho `--reviewed` (decision `d-reviewed`).
- Không đổi TaskRecord, mã thoát, tên cờ hay `behavior-snapshot.golden.json` ngoài các chuỗi mới.
- Không sửa `plan.md` tự động khi `--remove-check` (chỉ báo).

## Guardrails & Invariants
- Duy trì tương thích ngược: phần đầu mọi thông điệp lỗi giữ nguyên văn; hint chỉ thêm ở cuối.
- Giữ trần 300 dòng code cho `src/core/workflow` và `src/core/tasks`; không sửa danh sách miễn trừ.
- Không đường dẫn tuyệt đối, bí mật hay nội dung prompt trong thông điệp.
- Chỉ regenerate golden cho chuỗi mới; không dùng golden để làm một refactor qua.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | chk-errors | `pnpm vitest run test/integration/commands/workflow-flags.test.ts test/integration/commands/workflow-handlers.test.ts test/unit/core/workflow/scaffold-docs.test.ts test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/evidence-flags.test.ts` | focused |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-static | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6 | check-suite | `pnpm run test` | full |
