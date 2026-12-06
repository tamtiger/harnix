# Audit cách agent dùng Harnix

Script chạy tay, chỉ đọc, cục bộ: `node scripts/audit-agent-usage.mjs`. Nó đọc transcript của các agent trên máy bạn và đo agent thực sự dùng Harnix thế nào, để người bảo trì có số liệu quyết định cải tiến. Không phải lệnh public của `harnix`, không được phát hành cùng gói, không mạng, không ghi file, không telemetry. Tên cũ `scripts/audit-skill-usage.mjs` còn là lời chuyển tiếp trong bản 2.41.1.

## Cách chạy

```text
node scripts/audit-agent-usage.mjs [--agent claude|antigravity|kiro|codex|opencode ...] [--limit N]
  [--repo-only] [--since YYYY-MM-DD] [--compare <earlier-report.json>] [--format json|markdown] [--home <dir>]
```

- Mặc định in đúng một dòng JSON có `schemaVersion`, mỗi agent một khối; `--format markdown` in bảng cho người đọc.
- `--limit N` (mặc định 20) là số session mới nhất mỗi agent. `--repo-only` đếm N session mới nhất thuộc repo Harnix (bỏ qua session ở repo khác); không có cờ này, `sessions` gồm cả session bị bỏ qua và `skippedNotHarnix` cho biết bao nhiêu.
- `--since` bỏ session ghi lần cuối trước ngày đó. `--compare` đọc một báo cáo JSON cũ do bạn lưu (`> before.json`) và thêm khối `compare` với `before`, `after`, `delta` của từng tỷ lệ; script không tự ghi file lịch sử.
- Agent đọc được: Claude Code (`~/.claude/projects`, hoặc `CLAUDE_CONFIG_DIR`), Antigravity CLI (`~/.gemini/antigravity-cli/brain`), Kiro (`~/.kiro/sessions`), Codex (`~/.codex/sessions`, hoặc `CODEX_HOME`) và OpenCode (`~/.local/share/opencode/opencode.db`, hoặc `XDG_DATA_HOME/opencode`). Ba agent đầu đã kiểm trên phiên thật; Codex theo định dạng đã công bố, báo `unverified`; OpenCode đọc SQLite chỉ-đọc qua `node:sqlite` (Node 22.5+), nếu runtime cũ hơn thì báo `unsupported` thay vì lỗi. Cursor (không có transcript đọc được) nằm trong `unsupported`.

## Mẫu số và độ tin cậy

- Mọi chỉ số chỉ cộng trên session thuộc repo có `.harnix/config.yaml`. Claude và Kiro cho thư mục làm việc; Antigravity không có, nên script đi ngược lên từ thư mục của file đã sửa hoặc đã đọc. Chỉ kết quả (có hay không) rời khỏi hàm kiểm tra, không có đường dẫn.
- Mỗi tỷ lệ có dạng `{ n, d, rate, confidence }`; `rate` là `null` khi `d` bằng 0. `confidence` là `high` từ 30 quan sát, `medium` từ 10, `low` dưới 10. Tỷ lệ `failures` luôn `low` khi chưa đến một nửa lệnh `harnix` có kết quả đọc được; `repeatedReads` và `advisoryFollowed` là heuristic nên luôn `low`.
- Antigravity không ghi mã gọi, nên kết quả được ghép với lệnh theo thứ tự (kết quả `GENERIC` thứ i của một lượt gọi thuộc lệnh thứ i); Claude ghép theo `tool_use_id`, Kiro theo `toolCallId`.
- Dòng transcript hỏng hoặc lạ bị bỏ qua và đếm ở `unparsedLines`.
- Số liệu của một người dùng trên một máy: không suy ra cho mọi người dùng Harnix.

## Riêng tư

Đầu ra chỉ có số đếm. Không có đường dẫn, thư mục làm việc, nội dung lệnh, giá trị cờ, thông điệp lỗi, prompt subagent (adapter chỉ giữ một boolean "prompt có nhắc repo-map") hay tên skill ngoài danh mục. Với OpenCode, adapter mở `opencode.db` ở chế độ `readOnly` qua `node:sqlite` và chỉ đọc các cột cần thiết; không ghi, không chạy tiến trình, không mạng. Thông điệp lỗi của `harnix` được ánh xạ về một loại trong danh sách đóng (`flag-combination`, `plan-checklist`, `ready-gate`, `check-command`, `criterion-coverage`, `check-inputs`, `contract-revision`, `init-arguments`, `task-state`, `not-found`, `validation`, `lock-timeout`, `timeout`, `shell`, `workflow-other`), không khớp thì là `other`; chuỗi thô không được giữ. `test/workflow/audit/privacy.test.ts` dựng transcript có secret, đường dẫn và thông điệp lạ và khẳng định đầu ra sạch, và mã nguồn không dùng API ghi, tiến trình hay mạng.

## Chỉ số

| Chỉ số (`rates`) | Nghĩa | Mức đo |
| --- | --- | --- |
| `preflightBeforeEdit` | session sửa file sản phẩm đã chạy `workflow --preflight` trước lần sửa đầu | M |
| `taskForEdit` | session sửa file sản phẩm có ghi trạng thái task | M |
| `reviewBeforeFinish` | session `--finish` đã nạp `harnix-review` trước đó | M |
| `editedBeforeAnySkill` | session sửa file trước khi nạp bất kỳ skill nào | M |
| `briefWrites` | lệnh ghi `harnix workflow` có `--brief` | D |
| `inspectShare` | lệnh `--inspect` hoặc `--full` trên tổng lệnh `harnix` | D |
| `failures`, `resultCoverage` | lệnh `harnix` thất bại, và tỷ lệ lệnh có kết quả đọc được | R |
| `repoMapShare` | `harnix repo-map` so với tìm kiếm đệ quy (`grep -r`, `rg`, `Select-String`, `git grep`) | D |
| `repeatedReads` | lần đọc lại cùng một file (Claude, Antigravity, Kiro; heuristic) | M |
| `truncatedLoads` | lần nạp skill hoặc reference bị `head`/`tail` cắt | D |
| `triggers.<id>` | reference "MUST" đã được nạp trước thời điểm kích hoạt (`ready-review`, `pre-ready-risk` ở `ready/ready --reviewed`; `brownfield` ở lần sửa file sản phẩm đầu; `evidence` ở `--evidence`) | M |
| `advisoryFollowed` | kết quả `harnix` nêu một skill và skill đó được nạp trong 5 lệnh kế tiếp (heuristic, không phải quan hệ nhân quả) | M |
| `subagentPromptHasRepoMap` | prompt gọi subagent (`task`/`Task`/`Agent`) có nhắc `repo-map`; adapter chỉ giữ boolean, không giữ prompt | D |
| `childRepoMapShare` | trong session con (có `parent_id`), `harnix repo-map` so với tìm kiếm đệ quy | D |
| `epicMembersPerCommand` | số `--member` trung bình trên mỗi lệnh `workflow --init-epic` | D |

Mức đo: D thấy ngay trên dòng lệnh; R cần kết quả công cụ; M đo một phần (heuristic); K không đo được. `counters` còn có số lệnh lỗi thời (`staleCommands`: lệnh đã gỡ như `roadmap`, `--audit-ready`), `unknownSkills`, `unknownReferences`, `resultChars`, `bigResults` (kết quả trên 20.000 ký tự), `workflowMdReads`, `mainBulkReads` (file đọc bởi session chính, không phải session con) và `delegationRefLoaded` (số lần nạp `harnix skill harnix-plan --reference delegation`). Danh mục đầy đủ mọi lệnh, cờ workflow, skill và reference kèm mức đo nằm ở `scripts/audit/catalog.mjs`; `test/workflow/audit/catalog-drift.test.ts` lỗi khi thêm cờ, skill, reference hay lệnh mà quên danh mục.

Giới hạn đã biết: `brownfield` kích hoạt ở mọi lần sửa file sản phẩm đầu tiên, kể cả tạo file mới (skill chỉ bắt buộc khi sửa file có sẵn), nên tỷ lệ thấp hơn thực tế; `failures` tính cả lệnh shell hỏng quanh `harnix` (loại `shell`, `timeout`); một lần chạy trên 20–40 session chỉ là điểm xuất phát. Với OpenCode, cả `opencode.db` là một nguồn nên các session được cộng chung thành một `sampleSize`; `--since` lọc theo `time_updated` của từng session còn `--limit` không cắt số session bên trong DB (adapter chỉ đọc tối đa 50 session mới nhất và 2.000 part mỗi session), chỉ session nằm trong repo có `.harnix/config.yaml` mới được tính, và một DB WAL lớn mở read-only không được thì adapter trả rỗng thay vì lỗi.

## Từ số liệu đến cải tiến

Ngưỡng là điểm khởi đầu, chỉnh sau hai lần đo. Một cải tiến chỉ được chốt từ chỉ số có `confidence` cao hoặc trung bình.

| Tín hiệu | Ngưỡng | Cải tiến | Cần duyệt |
| --- | --- | --- | --- |
| Lệnh, skill hoặc cờ lỗi thời ở một agent | lớn hơn 0 | thêm finding `doctor` nhắc `harnix update --global` cho agent đó | Có |
| Cùng một loại lỗi tổ hợp cờ | từ 3 lần hoặc từ 2% kết quả | thêm hoặc sửa `hint` của lỗi; nếu hợp lý thì cho phép tổ hợp | Hint: không; đổi hành vi cờ: có |
| `inspectShare` | trên 10% lệnh `harnix` | siết câu token economy hoặc thêm hint ở preflight | Có (khối luôn nạp có trần token) |
| `repoMapShare` | dưới 10% | thêm hướng dẫn vào steering của agent không có PreToolUse hint | Có |
| `triggers.<id>` loaded dưới 70% (mẫu từ 10) | | viết lại điều kiện hoặc thêm advisory đúng lúc | Advisory: không; đổi skill: có |
| `preflightBeforeEdit` | dưới 90% | siết câu route hoặc hook context | Có |

Ví dụ từ lần chạy đầu và kết cục của chúng nằm ở mục "Cải tiến chốt từ lần chạy đầu" cuối tài liệu. Quy tắc rút ra: tách số liệu theo ngày (`--since`) trước khi quyết định, vì session cũ làm lệch số đếm về lỗi thời và về lỗi đã sửa.

## Lần chạy đầu (2026-11-30, `--repo-only --limit 40`)

Một máy, các số là số đếm. Antigravity 21 session Harnix (còn lại ít hơn 40), Codex 0.

| Chỉ số | Claude Code (37) | Antigravity (21) | Kiro (40) |
| --- | --- | --- | --- |
| `preflightBeforeEdit` | 11/27 | 11/17 | 13/32 |
| `briefWrites` | 528/569 | 244/292 | 508/702 |
| `failures` | 107/1001 | 39/543 | 203/1095 |
| `repoMapShare` | 195/709 | 69/487 | 8/938 |
| `triggers.ready-review` | 2/9 | 0/5 | 0/5 |
| `triggers.brownfield` | 0/27 | 0/17 | 0/32 |
| `advisoryFollowed` | 15/151 | 1/38 | 1/25 |

Đọc kết quả: tỷ lệ nạp reference MUST đúng lúc thấp ở cả ba agent (cần kiểm lại sau khi lọc brownfield khỏi file mới); tỷ lệ lỗi của Kiro cao nhất (một phần là lỗi cổng nội dung `contract-revision`, `ready-gate`, `task-state` và `shell`); Kiro hầu như không dùng `repo-map`.

## Cải tiến chốt từ lần chạy đầu

Chốt ở task `audit-driven-improvements` (2.41.2) sau khi tách số liệu theo ngày session (`--since`). Số đếm, không đường dẫn.

| Đề xuất | Số liệu | Quyết định | Cần duyệt |
| --- | --- | --- | --- |
| Danh sách id nhận dấu `+` (`--criteria`, `--criterion`, `--evidence-ids`, `--check`, `--epic-order`) | `--with-check` dùng `criteria=ac-1+ac-2` còn các cờ kia chỉ nhận phẩy hoặc khoảng trắng; `--criteria "ac-1+ac-4"` trả `contains invalid criterion ID format` không nêu lý do; từ 2026-11-25 có 4 lỗi loại này ở Claude, nhiều nhất trong các lỗi còn lại | Làm: `splitList` nhận thêm `+`, mô tả cờ, `workflow.md`, `--schema` (`constraints.idLists`) và tài liệu nêu cùng quy ước; id không chứa `+` nên không đầu vào hợp lệ nào đổi nghĩa; danh sách glob (`--input`) không đổi | Không (nới đầu vào) |
| Finding `doctor` cho agent mang hướng dẫn lỗi thời | `staleCommands` 0 trong 21 session Kiro từ 2026-10-01; con số 16 của lần chạy đầu đến từ session cũ hơn; `doctor --global` đã có `global-managed-outdated`, `obsolete`, `deleted` và báo Kiro `installed` không finding | Bác | Có, nếu làm lại |
| `--brief` đi với `--tick` | `harnix workflow --tick all --brief` chạy được ở bản hiện tại; các lỗi là của session trước 2.40 | Bác, đã sửa từ trước | Không |
| Tăng dùng `repo-map` cho Kiro | 2/448 lệnh ở các session Kiro từ 2026-11-10, dù hướng dẫn đã nằm trong khối luôn nạp từ 2026-11-09; không có session Kiro nào từ 2026-11-20; Kiro chưa có hook PreToolUse đã kiểm chứng | Hoãn: không có đòn bẩy trong phạm vi (trần token của khối luôn nạp không được nâng); cần research hook của Kiro và số liệu mới | Có |

Đo lại: `node scripts/audit-agent-usage.mjs --repo-only --since <ngày phát hành> --compare <báo cáo cũ>` sau vài tuần; chỉ chốt cải tiến từ chỉ số có `confidence` cao hoặc trung bình.
