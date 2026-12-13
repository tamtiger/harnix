# Implementation Plan: Hook nhắc harnix tool guard đúng lúc lệnh phá hủy

Thứ tự trong epic `agent-experience-audit-fixes`: member 3 bump `2.46.0-dev.3` (sau member 2).

## Execution Slices

Mỗi slice: RED rồi GREEN; `harnix repo-map --outline src/commands/pretool-hint.ts` và `--refs evaluateGuard` trước khi sửa; đọc `harnix skill harnix-implement --reference brownfield` trước khi sửa file có sẵn.

- [x] [chk-tool-hint] Slice 1 (ac-1, ac-3): RED trong `test/unit/commands/pretool-hint.test.ts` (Bash `git reset --hard`, `rm -rf ~`, `git push --force`, SQL `DROP TABLE x` có một dòng nhắc bắt đầu `Harnix:` nêu `harnix tool guard --command`, không chứa chữ của lệnh); GREEN trong `src/commands/pretool-hint.ts` (nhánh Bash/PowerShell, sau nhánh pipe skill và repo-map), dùng `GUARD_RULES`/`evaluateGuard` từ `src/core/tools/`.
- [x] [chk-tool-hint] Slice 2 (ac-2): RED im lặng cho `rm -rf ./dist`, `git status`, `git push origin main`, `harnix tool guard --command ...`, công cụ `Read`, và ngoài dự án (test `internal-context-cli.test.ts`); GREEN điều chỉnh predicate cho khớp.
- [x] [chk-tool-hint] Slice 3 (ac-3): test chéo hook và `guard` (lệnh guard deny gây nhắc, allow thì im); test kiến trúc `test/workflow/architecture.test.ts` thêm `pretool-hint.ts` vào danh sách không import `node:child_process`/`node:net`/`fetch` (chỉ thêm, không nới); tách file nếu vượt 300 dòng.
- [x] [chk-gates] Slice 4 (ac-4): xác nhận `src/configurators/claude.ts` matcher không đổi và `test/platform/claude-global.test.ts` xanh; cập nhật `docs/HARNIX_PRD.md` và `AGENTS.md` (nhánh nhắc guard, cách đo `use.tools.guard`); `pnpm run test:gates`; xác nhận `token-budgets.json` không đổi.
- [x] [chk-gates] Slice 5: bump `pnpm version:sync 2.46.0-dev.3 --kind added --summary "..."`.
- [x] [check-static] Slice 6: `pnpm format`, `pnpm run lint`, `pnpm typecheck` sau mỗi lần sửa.
- [x] [check-suite] Slice 7: suite đầy đủ `pnpm run test`; thử thật trên hồ sơ dùng một lần (không động vào home thật): pipe một payload PreToolUse giả vào `harnix context --platform claude` và xem dòng nhắc.

## Patterns to Mirror
- `src/commands/pretool-hint.ts` nhánh `rg`/`grep` (:141, :86-99): cấu trúc predicate rồi trả `additionalContext` tĩnh.
- `test/unit/commands/pretool-hint.test.ts` (:196-230): mẫu test nhắc và im lặng của nhánh pipe skill.

## NOT Building
- Không nhắc cho `precommit`, `redact`, `text-check`, `browser`, `peek` (decision `d-guard-only`).
- Không chặn lệnh, không chạy `guard` trong hook, không in lại lệnh.
- Không thêm chữ vào `workflow.md`, khối luôn nạp, skill; không đổi trần token.
- Không đổi matcher hay cấu hình `settings.json`.

## Guardrails & Invariants
- Hook im lặng ngoài dự án, không ghi file, không mạng, không tiến trình, không trạng thái.
- Một nguồn rule (`GUARD_RULES`); không sao chép regex.
- Test kiến trúc chỉ được thêm ràng buộc, không nới danh sách miễn trừ.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | chk-tool-hint | `pnpm vitest run test/unit/commands/pretool-hint.test.ts test/unit/core/tools/guard.test.ts test/unit/commands/internal-context-cli.test.ts test/workflow/architecture.test.ts` | focused |
| ac-1, ac-2, ac-3, ac-4 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4 | check-static | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
