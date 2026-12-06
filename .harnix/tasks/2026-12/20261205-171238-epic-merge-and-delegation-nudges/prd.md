# PRD: Nhắc gộp epic thành task Full và nhắc subagent dùng repo-map

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Giảm epic chia quá nhiều member Lite cùng lệnh check và việc agent không giao thu thập cho subagent dùng repo-map, bằng advisory chỉ thông tin, hint preflight/hook, và số đo audit OpenCode.

Bằng chứng (đọc lại session OpenCode 1–5/12/2026, session Kiro tháng 8, và 13 epic ở 5 repo; số liệu do subagent haiku thu thập, độ tin cậy trung bình):
- Khoảng 9 trong 13 epic có member cùng lệnh check và cùng module; có epic 5 member mỗi member 1 tiêu chí trên cùng một file test, 7–8 member Lite cùng `npm test`/`run_gut.ps1`. Quy tắc gộp chỉ nằm trong reference `epic`, nạp theo yêu cầu.
- Ngược lại có chuỗi 3–5 task liên quan tạo rời không epic (5 Full ở `bryo`, 3 Lite ở `retails`).
- 0/10 prompt `task` (subagent) nhắc `harnix`/`repo-map`; không child nào chạy `repo-map`; agent chính tự đọc 21–392 file và chạy 29–158 lệnh tìm kiếm đệ quy; reference `delegation` không được nạp ở session nào. Model child đã là model rẻ.
- Chưa loại trừ: `harnix` trên PATH của các repo đó có thể cũ hơn 2.41.4–2.41.6 (có lỗi "does not accept operands" đã sửa ở 2.41.2). Bước 0 của plan là kiểm tra điều này.

Giả định:
- `assumed`: tên công cụ subagent của Claude Code trong `tool_name` của PreToolUse (chưa kiểm trong phiên này); tác động nếu sai: matcher không khớp, hook im lặng (không hại). Slice 3 kiểm bằng tài liệu platform trong `src/core/platform/facts.ts` rồi chốt tên.
- `validated`: `PreToolUse` hiện có matcher `Grep|Bash|PowerShell` trong `src/configurators/claude.ts` (đã đọc).
- `assumed`: `node:sqlite` có trong Node của người bảo trì (Node 26 trên máy này); script audit không phát hành cùng gói và gói vẫn Node >=18. Tác động nếu sai: adapter OpenCode báo `unsupported` thay vì lỗi.
- `unknown`: tên phiên bản `harnix` thực sự chạy trong các session đã đọc; bước 0 của plan trả lời.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Advisory chỉ thông tin (`notice:`) cho epic cùng lệnh check và cho chuỗi task rời; phép thử một câu trong `harnix-plan`.
  - `delegationHint` ở preflight, khối preamble trong `delegation`, nhắc ở hook PreToolUse của Claude khi sinh subagent.
  - Hint cho các lỗi cờ lặp lại; adapter OpenCode và chỉ số mới cho script audit.
- **Out-of-Scope (Non-Goals)**:
  - Không từ chối `--init-epic` hay đổi hành vi cờ (người dùng chưa chọn; mặc định chỉ notice).
  - Không nâng trần token của khối luôn nạp; không nâng bất kỳ trần nào trong `token-budgets.json`.
  - Không thêm hook cho OpenCode/Cursor/Kiro, không thêm lệnh public, không đổi schema TaskRecord.
  - Không điều tra thêm việc dùng `--reset-breaker` không có cấp quyền (ghi như rủi ro còn lại, chưa xác minh).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Khi một member epic vào ready/ready và epic có từ 3 member chưa hủy mà mọi member khai cùng một lệnh required check (hoặc mỗi member chỉ có tối đa 1 tiêu chí), transition in notice khuyên gộp thành một task Full nhiều tiêu chí; advisory chỉ thông tin, không đổi valid, exit code hay TaskRecord
- **ac-2**: workflow --init in notice khi đã có từ 2 task khác chưa kết thúc, không thuộc epic, tạo trong 24 giờ và trùng tiêu đề từ 2 từ khóa trở lên, nhắc dùng một Full task hoặc epic; chỉ thông tin
- **ac-3**: harnix-plan SKILL.md và reference epic nêu phép thử một câu: epic chỉ khi member khác lệnh check, cwd, rủi ro hoặc thứ tự, còn cùng lệnh thì một Full nhiều tiêu chí; token-budgets.json không bị nâng
- **ac-4**: workflow --preflight in thêm một dòng cố định delegationHint nhắc giao việc thu thập hàng loạt cho subagent model rẻ kèm harnix skill harnix-plan --reference delegation; schema và golden đổi đúng chuỗi mới
- **ac-5**: Reference delegation mở đầu bằng khối preamble ba dòng để dán vào prompt subagent (dùng harnix repo-map trước khi đọc file, chỉ đọc, trả file:line), và một test ghim khối đó
- **ac-9**: Hook PreToolUse của Claude có thêm matcher cho công cụ subagent và in một nhắc preamble tĩnh qua additionalContext; không chặn, không giữ trạng thái, im lặng ngoài dự án đã khởi tạo
- **ac-6**: Lỗi --brief trên harnix pause và repo-map, status --inspect, và --refs với giá trị không phải identifier mỗi lỗi có hint nêu lệnh hoặc cờ đúng
- **ac-7**: scripts/audit-agent-usage.mjs có adapter OpenCode đọc SQLite chỉ-đọc qua node:sqlite và các chỉ số subagentPromptHasRepoMap, childRepoMapShare, mainBulkReads, delegationRefLoaded, epicMembersPerCommand; đầu ra chỉ số đếm, catalog và test riêng tư vẫn xanh
- **ac-8**: README, AGENTS.md, docs workflow/PRD/AGENT_USAGE_AUDIT, template workflow.md (selfhost:sync), CHANGELOG và version bump patch 2.41.7 đồng bộ với thay đổi

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
