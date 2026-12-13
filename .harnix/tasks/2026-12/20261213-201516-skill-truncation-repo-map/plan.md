# Implementation Plan: Đo đúng skill bị cắt đuôi và nhắc repo-map ở chỗ còn im lặng

Thứ tự trong epic `agent-experience-audit-fixes`: member 2 bump `2.46.0-dev.2` (sau member 1).

## Execution Slices

Mỗi slice: RED (thấy lỗi đúng lý do) rồi GREEN; `harnix repo-map --outline scripts/audit/metrics/skills.mjs` trước khi sửa; đọc `harnix skill harnix-implement --reference brownfield` trước khi sửa file có sẵn.

- [x] [chk-audit-skill] Slice 1 (ac-1): RED trong `test/workflow/audit/metrics.test.ts` (fixture: nạp `--raw | head -c 9000` có kết quả kết thúc bằng `-- end of skill --` không tăng `truncatedLoads`; kết quả thiếu dòng đó tăng; không có kết quả tăng `cutPipeLoads`); GREEN trong `scripts/audit/metrics/skills.mjs` (ghép kết quả theo `callId` như `cli.mjs`).
- [x] [chk-audit-skill] Slice 2 (ac-2): RED test chéo hook và audit (đọc hai danh sách lệnh cắt và so sánh) và fixture `select-object` viết thường; GREEN sửa regex `CUT_AFTER_SKILL` không phân biệt hoa thường và đồng bộ danh sách với `src/commands/pretool-hint.ts` (xuất danh sách thành hằng dữ liệu nếu cần).
- [x] [chk-audit-skill] Slice 3 (ac-3): RED trong `test/unit/commands/pretool-hint.test.ts` (`git grep Foo` có nhắc; `git grep "a b"`, regex, và ngoài dự án thì im lặng); GREEN trong `src/commands/pretool-hint.ts` (khoảng :141), dùng đúng quy tắc `SYMBOL` đã có.
- [x] [chk-gates] Slice 4 (ac-4): cập nhật `docs/AGENT_USAGE_AUDIT.md` (định nghĩa `truncatedLoads`, `cutPipeLoads`, số cũ không so được); `AGENTS.md` đoạn audit nếu nhắc `truncatedLoads`; `pnpm run test:gates`.
- [x] [chk-gates] Slice 5: bump `pnpm version:sync 2.46.0-dev.2 --kind changed --summary "..."`; không sửa SKILL.md ngoài dòng phiên bản do `version:sync`.
- [x] [check-static] Slice 6: `pnpm format`, rồi `pnpm run lint` và `pnpm typecheck` sau mỗi lần sửa.
- [x] [check-suite] Slice 7: suite đầy đủ `pnpm run test`; chạy lại `node scripts/audit-agent-usage.mjs --repo-only --since 2026-12-10` để xem `truncatedLoads` mới và ghi số vào decision (không in đường dẫn).

## Patterns to Mirror
- `scripts/audit/metrics/cli.mjs` (ghép `callId` giữa lệnh và kết quả, danh sách đóng, chỉ đếm): mẫu cho cách đọc kết quả của `skills.mjs`.
- `src/commands/pretool-hint.ts` nhánh `rg` (:141): mẫu cho nhánh `git grep`.

## NOT Building
- Không rút gọn skill, không thêm tiêu đề kích thước, không đổi `SKILL_END_MARKER`.
- Không thêm nhắc cho `sed -n` hay `cat | head` (hook không giữ trạng thái).
- Không đổi trần token hay `SKILL.md` (ngoài dòng phiên bản).
- Không thêm cờ workflow hay lệnh public.

## Guardrails & Invariants
- Audit chỉ đọc, báo cáo chỉ có số đếm; test riêng tư giữ xanh.
- Hook im lặng ngoài dự án, không chạy lệnh, không ghi file, không mạng.
- Số liệu mới không so với báo cáo cũ; ghi rõ trong docs.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | chk-audit-skill | `pnpm vitest run test/workflow/audit test/unit/commands/pretool-hint.test.ts` | focused |
| ac-1, ac-2, ac-3, ac-4 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4 | check-static | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
