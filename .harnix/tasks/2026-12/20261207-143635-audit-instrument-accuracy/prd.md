# PRD: Sửa độ chính xác bộ đo audit agent (adapter, subagent, chỉ số tuân thủ)

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Audit 2026-12-07 trên Claude Code (39 session), Antigravity (21) và Kiro (60) cho nhiều chỉ số đáng lo: `delegationRefLoaded` luôn 0, `reviewBeforeFinish` 0/14 ở mọi nền tảng, `editedBeforeAnySkill` 19/29 (Claude) và 42/49 (Kiro), `repoMapShare` của Kiro 24/1174. Đọc session và mã cho thấy phần lớn số này là điểm mù của bộ đo, không phải bằng chứng agent làm sai:

- Adapter Claude chỉ quét `projects/<dir>/*.jsonl`, nên bỏ qua `<session>/subagents/agent-*.jsonl`; mọi chỉ số uỷ thác của Claude (`childRepoMapShare`, `mainBulkReads`) thiếu. Transcript còn lặp `tool_use` (3968 bản ghi so với 2153 id duy nhất) và luồng sự kiện không khử trùng.
- Adapter Kiro bỏ `read_files`, `grep_search`, `file_search`, `sub_agent_start` (71), `orchestrate_subagent` (17), `disclose_context`; Kiro nạp steering tự động nên "chưa nạp skill" bị đếm sai.
- Adapter Antigravity bỏ `view_file` (5813 lần), `replace_file_content`, `write_to_file`, `grep_search`, `invoke_subagent`; 814 trong 929 lần "đọc lại" là đọc phân trang khác dải dòng.
- Chỉ số tuân thủ không phân biệt sửa tài liệu hợp lệ theo Bypass, và không tính subagent reviewer.

Mục tiêu: bộ đo đáng tin để các quyết định cải tiến sau đó (review trước finish, nhắc uỷ thác, hint) dựa vào số thật.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - `scripts/audit/**` (adapter Claude, Kiro, Antigravity; chỉ số `delegation`, `navigation`, `compliance`, `skills`, `cli`), `scripts/audit-agent-usage.mjs`, test `test/workflow/audit/**`, fixture `test/support/audit-fixtures.ts`, `docs/AGENT_USAGE_AUDIT.md`.
  - Chạy lại audit thật để ghi số mới (số đếm) vào tài liệu.
- **Out-of-Scope (Non-Goals)**:
  - Đổi skill, `workflow.md`, hook, CLI hay thông điệp lỗi (thuộc task `cli-error-hints` và các quyết định sau khi có số mới).
  - Thêm nền tảng mới, đọc Codex (`~/.codex` không có `sessions/`) hay Cursor.
  - Thêm API ghi file, tiến trình hoặc mạng vào audit.
  - Đổi tên chỉ số hiện có hay `schemaVersion`.
  - Kết luận về hành vi agent; task này chỉ làm bộ đo đúng.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Adapter Claude chỉ tạo sự kiện từ record assistant: một tool_use mang cùng id trong record api-request, api-request-blob hoặc api-request-shape không tạo thêm sự kiện command, read, edit, search hay subagent.
- **ac-2**: Adapter Claude đọc cả projects/<dir>/<session>/subagents/agent-*.jsonl với child=true, nên childRepoMapShare, childSearchCalls và mainBulkReads tách được session con khỏi session chính.
- **ac-3**: Adapter Kiro nhận read_files, grep_search, file_search, list_directory, sub_agent_start, orchestrate_subagent và disclose_context, nên repoMapShare, subagentPrompts và số lần nạp skill phản ánh công cụ gốc của Kiro.
- **ac-4**: Adapter Antigravity nhận view_file, grep_search, replace_file_content, multi_replace_file_content, write_to_file, invoke_subagent và skill_harnix-*, và vẫn ghép kết quả đúng thứ tự.
- **ac-5**: delegationRefLoaded đếm mọi biến thể lệnh nạp reference delegation (thêm --raw, thứ tự cờ khác, harnix-plan, harnix-implement hoặc harnix-verify) ở cả session chính và session con.
- **ac-6**: repeatedReads chỉ tính một lần đọc lại khi cùng đường dẫn và cùng dải dòng (offset, limit, StartLine, EndLine); đọc phân trang khác dải không bị tính.
- **ac-7**: editedBeforeAnySkill không tính sửa chỉ chạm file tài liệu (docs, README, file .md) và tính việc nạp skill qua đọc SKILL.md, disclose_context hoặc steering tự nạp.
- **ac-8**: Test privacy và catalog-drift vẫn xanh: audit không dùng API ghi, tiến trình hay mạng, và catalog liệt kê đủ hành vi mới.
- **ac-9**: Bộ phân loại lỗi trong scripts/audit/metrics/cli.mjs xếp các thông điệp hiện có (đã nêu hint hoặc không) vào loại đóng đúng thay vì other: --init thiếu tiêu đề, --prd-file cần --mode full, --epic xung đột follow-up, evidence chỉ đi với --criterion, và repo-map nhận tối đa một cờ truy vấn.
- **ac-10**: reviewBeforeFinish tính subagent reviewer (code-reviewer, typescript-reviewer và tương tự) đã chạy trước lệnh finish.
- **ac-11**: docs/AGENT_USAGE_AUDIT.md ghi lại định nghĩa mới của các chỉ số, các giới hạn đo còn lại, và việc số mới không so trực tiếp được với số cũ.

## Assumptions (Giả định)
| Giả định | Mức | Tác động nếu sai |
| --- | --- | --- |
| Transcript subagent Claude nằm ở `projects/<dir>/<session>/subagents/agent-*.jsonl` | validated (thấy file thật trên máy) | Slice 2 phải đổi glob |
| Bản lặp `tool_use` chỉ nằm ở record `api-request*`; record `assistant` có id duy nhất (2688 `tool_use`, 2688 id, 35 file) | validated (đếm lại 2026-12-07, sửa kết luận sai ban đầu đếm lẫn mọi loại record) | Adapter đã đúng; Slice 1 chỉ là test chốt hành vi (không cần mã mới); số cũ về read/search không bị phồng vì lặp |
| Antigravity dùng `view_file`, `replace_file_content`, `write_to_file`, `grep_search`, `invoke_subagent` | validated (đếm tên trong transcript) | Danh sách tên công cụ ở Slice 4 sai |
| Hình dạng Kiro: `payload.type` là `tool_call` (`toolName`, `toolCallId`, `args`), `tool_result` và `sub_agent_start` (`subAgentName`, `prompt`); `read_files` dùng `args.path`/`offset`/`limit`, `grep_search` và `file_search` dùng `args.query`, `disclose_context` dùng `args.name`; `subAgentName` có `code-reviewer`, `semantic_reviewer`, `context-gatherer`, `general-task-execution`, `introspect` | validated (subagent đọc 122 file, 11.583 cặp call/result khớp; chưa tự kiểm từng khóa) | Slice 3 viết fixture theo các khóa này; khóa sai thì test audit thật vẫn ra 0 |
| `orchestrate_subagent` có thể đã sinh các `sub_agent_start` riêng | assumed | Chỉ đếm `sub_agent_start` là subagent; không đếm `orchestrate_subagent` riêng để tránh đếm đôi (ghi decision) |
| Hình dạng Antigravity: `view_file` (`AbsolutePath`, `StartLine`, `EndLine`), `grep_search` (`Query`), `replace_file_content`/`multi_replace_file_content`/`write_to_file` (`TargetFile`), `invoke_subagent` (`Prompt`, `Model`, `Role`, `TypeName`); kết quả ghép theo `step_index` + 1 | validated (subagent đọc 114 file; 228 mẫu khớp thứ tự) | Slice 4 |
| Hình dạng Claude subagent: `<sid>/subagents/agent-<id>.jsonl` kèm `.meta.json` (`agentType`, `toolUseId`); dòng có `isSidechain`, `agentId`, `cwd`; `Agent` input có `subagent_type`, đôi khi `model` | validated (subagent đọc 35 file) | Slice 2, 7b |
| Lý do `delegationRefLoaded` bằng 0 khi một subagent thấy 6 lần nạp trong transcript | unknown (cao) | Slice 5 bắt đầu bằng tái hiện trên dữ liệu thật; nếu là regex thì sửa regex, nếu agent thật sự không nạp thì giữ số 0 và ghi vào tài liệu |
| Loại reviewer của Claude (`subagent_type`: `code-reviewer`, `typescript-reviewer`, `pr-test-analyzer`) nhận ra bằng chuỗi `review` hoặc `test-analyzer` | validated cho tên đã thấy (4 giá trị) | Tên mới ngoài danh sách không được tính; Slice 7b |

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Audit là script chạy tay, chỉ đọc, cục bộ, không phát hành cùng gói; mọi ràng buộc của `test/workflow/audit/privacy.test.ts` giữ nguyên (không `writeFile`, `spawn`, `fetch`, ...; kể cả trong chú thích).
- Đầu ra chỉ có số đếm: không đường dẫn, prompt, lệnh hay tên ngoài danh mục. Loại subagent chỉ ra ngoài dưới dạng boolean.
- Tên công cụ native chỉ thêm khi đã quan sát trong transcript thật; không đoán.
- Mọi thay đổi tuân thủ AGENTS.md (test đi kèm, file test tối đa 400 dòng, builder trong `test/support/`, alias `src/...` và `test/...`) và các guide trong `.harnix/spec/guides/`.
