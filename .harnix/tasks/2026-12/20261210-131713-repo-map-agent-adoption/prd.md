# PRD: Đo và tăng mức dùng repo-map của agent

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

Quy ước của dự án là agent dùng `harnix repo-map --refs/--outline` trước khi Grep một symbol hay đọc lại một file. Số đo Claude (`node scripts/audit-agent-usage.mjs`, 12 session Harnix, 2026-12-10): `repoMapShare` 23 trên 452 lần tìm kiếm (5,1%, độ tin cậy cao); ở session con `childRepoMapShare` 2 trên 98 (2%, cao) dù `subagentPromptHasRepoMap` là 7 trên 14 (50%, thấp). Nhắc bằng chữ trong prompt gần như không đổi hành vi của subagent. Các nền tảng khác thấp tương tự (Antigravity khoảng 15%, Kiro khoảng 5%, OpenCode 0%, độ tin cậy thấp).

Nguyên nhân đã tìm được (`research.md` của epic, mục 6): hook nhắc đúng lúc là `PreToolUse` (`src/commands/pretool-hint.ts`) nhưng chưa được cài trên máy này (`setup --claude --dry-run` báo tạo mới). Người dùng đã đồng ý và hook đã được cài bằng `harnix setup --claude` ngày 2026-12-10 (hành động ngoài repo, ghi `~/.claude`). Hook chỉ nhắc khi mẫu tìm là một định danh duy nhất; chưa có số đo tỷ lệ tìm kiếm rơi ngoài hình dạng đó.

Task này đo trước và chỉ đổi code khi số đo chỉ ra khoảng trống, theo nguyên tắc của epic (không thêm config, skill, cờ CLI hay trần token; logic TypeScript xác định; mỗi thay đổi có benchmark đơn giản).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Mở rộng `scripts/audit-agent-usage.mjs` và `scripts/audit/catalog.mjs` để đếm lời gọi tìm kiếm theo hình dạng và theo việc hook `harnix` có hoạt động hay không, chỉ in số đếm; cập nhật `docs/AGENT_USAGE_AUDIT.md`.
  - Ghi số đo `repoMapShare` và `childRepoMapShare` của Claude trước và sau khi cài hook vào evidence (cần session mới sau khi cài; ghi `n` và `confidence`).
  - Quyết định có mở rộng `pretoolHintFor` hay không dựa trên số đo; việc mở rộng, nếu có, thêm qua replan có kiểm soát với tiêu chí và check riêng, không làm trong cùng lần ready này.
  - Đóng epic: `pnpm version:sync 2.44.0 --fold-dev`, CHANGELOG, `harnix-review` một lần trên toàn bộ diff của epic.
- **Out-of-Scope (Non-Goals)**:
  - Không thêm chữ vào khối luôn nạp, skill hay reference (`dec-no-text`).
  - Không thêm skill, cờ CLI, config hay trần token; hook không bao giờ chặn lệnh.
  - Không chạy `repo-map` trong hook và không thêm trạng thái vào hook.
  - Không cài hook cho nền tảng ngoài Claude; không đổi `~/.claude` thêm ngoài `setup --claude` đã chạy.
  - Chưa làm gợi ý qua sự kiện `SubagentStart` vì chưa xác minh tài liệu (xem Assumptions).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: `audit-agent-usage.mjs` đếm lời gọi tìm kiếm theo hình dạng (định danh đơn, nhiều định danh, đường dẫn, đọc cả file nguồn) cho mỗi nền tảng, chỉ in số đếm (không đường dẫn, lệnh hay prompt); `scripts/audit/catalog.mjs` liệt kê các khóa mới.
- **ac-2**: `pnpm test:gates` vẫn qua sau khi thêm chỉ số audit và cập nhật `docs/AGENT_USAGE_AUDIT.md`.

Bằng chứng bổ sung (không phải check bắt buộc, ghi vào evidence ở bước verify): `repoMapShare` và `childRepoMapShare` của Claude trước (đã có: 5,1% và 2%) và sau khi cài hook, kèm `n` và `confidence`; kết luận mở rộng hook hay không; báo trung thực nếu mẫu quá nhỏ.

## 3b. Assumptions

- **validated** (2026-12-10): trước khi cài, `~/.claude/settings.json` không có nhóm hook `harnix` trong `UserPromptSubmit` và `PreToolUse`; sau `harnix setup --claude` có cả hai, cùng `shell: powershell` và matcher `Grep|Bash|PowerShell|Task|Agent`; hook trả gợi ý `harnix repo-map --refs <symbol>` cho Grep một định danh.
- **validated**: chỉ số audit hiện tại và nguồn của chúng (`counters`, `rates` của `claude`), và việc script chỉ in số đếm.
- **assumed**, tác động cao: mức dùng `repo-map` tăng có ý nghĩa sau khi hook hoạt động; nếu sau ít nhất 10 session mới `repoMapShare` không đổi, kết luận là hook chưa đủ và mới cần mở rộng, không kết luận trước.
- **assumed**, tác động trung bình: `scripts/audit` đọc được tên công cụ và hình dạng mẫu tìm từ transcript mà không phải in nội dung; kiểm bằng `test/workflow/audit/privacy.test.ts`.
- **unknown**, tác động trung bình: Claude Code có cho `SubagentStart` chèn `additionalContext` vào ngữ cảnh subagent hay không (sự kiện có trong `settings.json` của máy này nhưng chưa đọc tài liệu chính thức); đọc tài liệu trước khi lập kế hoạch cho bước này.
- **unknown**, tác động trung bình: tỷ lệ lời gọi tìm kiếm rơi ngoài hình dạng định danh đơn; ac-1 tạo ra số này.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- `scripts/audit-agent-usage.mjs` chỉ đọc transcript cục bộ; không thêm API ghi file, tiến trình hay mạng (`test/workflow/audit/privacy.test.ts` chặn); mọi khóa mới phải có trong `scripts/audit/catalog.mjs` (`catalog-drift.test.ts` chặn).
- Đầu ra chỉ gồm số đếm: không đường dẫn, lệnh, thông điệp, prompt hay tên ngoài danh mục; mỗi tỷ lệ kèm `n`, `d`, `confidence`; số mới không so trực tiếp với số trước khi định nghĩa đổi (ghi chú trong `docs/AGENT_USAGE_AUDIT.md`).
- Không đổi `pretool-hint.ts`, hook, template hay skill trong lần ready này; thay đổi hook (nếu có) đi qua replan và giữ hook tĩnh, không trạng thái, không chặn, không chạy `repo-map`.
- Không đổi trần token, không regenerate `test/workflow/behavior-snapshot.golden.json`, không hạ coverage floor, không mutate home thật trong test.
- Bump phiên bản duy nhất của task này là phát hành đóng epic `pnpm version:sync 2.44.0 --fold-dev` (member cuối theo thứ tự); member 2 đổi thành bump `2.44.0-dev.2`.
