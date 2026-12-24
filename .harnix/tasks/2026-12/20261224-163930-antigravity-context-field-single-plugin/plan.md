# Kế hoạch

- [x] [chk-exercise-agy] Slice 1 (ac-1): thử `systemMessage` bằng `scripts/exercise-antigravity-hook.mjs` trong profile tạm; ghi kết quả vào `research/antigravity-field.md` (trường nào tới model).
- [x] [chk-antigravity] Slice 2 (ac-1): nếu `systemMessage` tới model, viết test đỏ ở `test/platform` rồi đổi `formatPlatformPayload` trong `src/commands/internal-context.ts`; cập nhật PRD và IMPLEMENTATION_PLAN mục 4.
- [x] [chk-exercise-agy] Slice 3 (ac-2): hướng dẫn người dùng kiểm Desktop (plugin `config/plugins` có chạy không); ghi kết quả. Không có bằng chứng thì dừng ở đây, ac-2 ghi quyết định giữ nguyên.
- [x] [chk-antigravity] Slice 4 (ac-2, ac-3): bỏ root `cli` trong `src/core/platform/records.ts`; test đỏ cho gỡ file cũ (chưa sửa thì xóa, đã sửa thì giữ) rồi hiện thực trong lifecycle `update --global`/`uninstall --global`.
- [x] [check-suite] Slice 5: tài liệu (README, AGENTS.md, template), version patch, `pnpm test`, lint, typecheck.

## Rollback
Revert commit; `setup --antigravity` ghi lại plugin cũ.
