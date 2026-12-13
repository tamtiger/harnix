# PRD: Hook nhắc harnix tool guard đúng lúc lệnh phá hủy

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

`harnix tool` (v2.45.0) đóng gói 13 công cụ, nhưng trong 3 session audit gần đây không có lần nào agent tự gọi tool để làm việc thật (chỉ lần thử liệt kê và một lần `secrets` trong session xây tool). Nguyên nhân giả thuyết: agent không biết tool tồn tại. Trong `src/` chỉ `src/templates/harnix/workflow.md:80` nhắc `harnix tool` một dòng; hook, skill và khối luôn nạp không nhắc. `workflow.md` đã 2490/2500 token, `harnix-plan` 1698/1700 và khối luôn nạp 1536/1540, nên không thêm chữ vào đó được.

Hook PreToolUse của Claude (`src/commands/pretool-hint.ts`) đã nhắc repo-map và ủy thác, tĩnh, không chặn. `guard` (`src/core/tools/guard.ts`, `guard-rules.ts`) phán lệnh shell hoặc SQL phá hủy bằng rule thuần (không import nào, không I/O): một điểm nhắc đúng lúc và rẻ.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Nhánh trong hook PreToolUse (Bash, PowerShell) nhắc `harnix tool guard` khi lệnh khớp một `GUARD_RULES`.
  - Test hook (nhắc, im lặng), test dùng chung rule với `guard`, test kiến trúc không import tiến trình hay mạng.
  - Cập nhật `docs/HARNIX_PRD.md` và `AGENTS.md`.
- **Out-of-Scope (Non-Goals)**:
  - Nhắc cho `precommit`, `redact`, `text-check`, `browser`, `peek` (decision `d-guard-only`; chờ số đo).
  - Chặn lệnh hay chạy `guard` thay agent (hook không chạy gì).
  - Thêm chữ vào `workflow.md`, khối luôn nạp hay skill; đổi trần token.
  - Nền tảng khác Claude (chỉ Claude có hook PreToolUse).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Hook PreToolUse (nền tảng claude, công cụ Bash hoặc PowerShell) in đúng một dòng nhắc tĩnh bắt đầu bằng 'Harnix:' nêu 'harnix tool guard --command <lệnh>' khi lệnh khớp một rule của guard (xóa đệ quy gốc hoặc home, git push --force, git reset --hard, git clean -f, ghi đè đĩa, tải về rồi chạy, DROP, TRUNCATE, DELETE hoặc UPDATE không WHERE); dòng nhắc không chứa chữ nào của lệnh, exit code 0 và lệnh vẫn được phép chạy.
- **ac-2**: Hook im lặng (không in gì, exit code 0) với lệnh không khớp rule guard ('rm -rf ./dist', 'git status', 'git push origin main'), với lệnh đã là 'harnix tool guard ...', khi công cụ không phải Bash hoặc PowerShell, và ngoài dự án Harnix đã khởi tạo.
- **ac-3**: Các rule dùng để nhắc là cùng GUARD_RULES mà 'harnix tool guard' dùng (một nguồn duy nhất, không sao chép regex); test đưa một lệnh bị guard deny vào hook và thấy nhắc, và một lệnh guard allow thì im lặng; test kiến trúc xác nhận src/commands/pretool-hint.ts không import node:child_process, node:net hay fetch.
- **ac-4**: Không đổi matcher 'Grep|Bash|PowerShell|Task|Agent' trong cấu hình hook Claude (setup/update --global không ghi lại file settings.json khi đã cài), không đổi workflow.md, khối luôn nạp hay trần trong token-budgets.json; docs/HARNIX_PRD.md và AGENTS.md mô tả nhánh nhắc guard và cách đo (use.tools.guard của audit trước và sau).

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- Hook: không chạy tiến trình, không ghi file, không mạng, không giữ trạng thái; im lặng ngoài dự án; không bao giờ chặn (exit code 0). Dòng nhắc là chuỗi tĩnh, không in lại lệnh (có thể chứa bí mật).
- Hướng phụ thuộc: `commands -> core`; `src/commands/pretool-hint.ts` chỉ import hàm thuần từ `src/core/tools/guard-rules.ts` (hoặc `guard.ts`), không đi qua `tool-process`.
- Một nguồn rule: không sao chép regex của guard; `guard-rules.ts` không import gì, giữ nguyên.
- Trần 300 dòng code mỗi file `src/` và complexity ≤ 20: nếu `pretool-hint.ts` vượt thì tách nhánh sang file mới trong `src/commands/`.
- Không đổi `src/configurators/claude.ts` (matcher đã phủ Bash và PowerShell).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions

| Giả định | Trạng thái | Tác động nếu sai |
| --- | --- | --- |
| `guard-rules.ts` thuần, export `GUARD_RULES` và `segmentsOf` (outline 1-120), không import nào | validated (đọc outline và `grep ^import`) | Không |
| `evaluateGuard(kind, text)` ở `guard.ts:4-8` dùng được trực tiếp từ hook | assumed (đọc tên hàm, chưa đọc thân) | Nếu cần I/O thì chỉ gọi `GUARD_RULES`; xem risk `r-hook-cost` |
| `pretool-hint.ts` còn dưới 300 dòng sau khi thêm nhánh | assumed (outline thấy ~150 dòng) | Tách file |
| Hook Claude đã gọi `isPreToolUseEvent` và có sẵn đường im lặng ngoài dự án | validated (`internal-context-cli.ts:22`) | Không |
| Agent bỏ qua nhắc tĩnh (advisoryFollowed chỉ 14%) | assumed | Nhắc ít giá trị; đo bằng `use.tools.guard` và gỡ nếu không tăng (risk `r-guard-noise`) |
