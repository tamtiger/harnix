# Audit cách agent dùng Harnix

Script chạy tay, chỉ đọc, cục bộ: `node scripts/audit-agent-usage.mjs`. Nó đọc transcript của các agent trên máy bạn và đo agent thực sự dùng Harnix thế nào, để người bảo trì có số liệu quyết định cải tiến. Không phải lệnh public của `harnix`, không được phát hành cùng gói, không mạng, không ghi file, không telemetry. Tên cũ `scripts/audit-skill-usage.mjs` còn là lời chuyển tiếp trong bản 2.41.1.

## Cách chạy

```text
node scripts/audit-agent-usage.mjs [--agent claude|antigravity|kiro|codex|opencode ...] [--limit N]
  [--repo-only] [--since YYYY-MM-DD] [--compare <earlier-report.json>] [--format json|markdown] [--home <dir>]
  [--repeats] [--correlate]
```

- Mặc định in đúng một dòng JSON có `schemaVersion`, mỗi agent một khối; `--format markdown` in bảng cho người đọc.
- `--limit N` (mặc định 20) là số session mới nhất mỗi agent. `--repo-only` đếm N session mới nhất thuộc repo Harnix (bỏ qua session ở repo khác); không có cờ này, `sessions` gồm cả session bị bỏ qua và `skippedNotHarnix` cho biết bao nhiêu.
- `--since` bỏ session ghi lần cuối trước ngày đó. `--compare` đọc một báo cáo JSON cũ do bạn lưu (`> before.json`) và thêm khối `compare` với `before`, `after`, `delta` của từng tỷ lệ; script không tự ghi file lịch sử.
- Agent đọc được: Claude Code (`~/.claude/projects`, hoặc `CLAUDE_CONFIG_DIR`), Antigravity CLI (`~/.gemini/antigravity-cli/brain`), Kiro (`~/.kiro/sessions`), Codex (`~/.codex/sessions`, hoặc `CODEX_HOME`) và OpenCode (`~/.local/share/opencode/opencode.db`, hoặc `XDG_DATA_HOME/opencode`). Ba agent đầu đã kiểm trên phiên thật; Codex theo định dạng đã công bố, báo `unverified`; OpenCode đọc SQLite chỉ-đọc qua `node:sqlite` (Node 22.5+), nếu runtime cũ hơn thì báo `unsupported` thay vì lỗi. Cursor (không có transcript đọc được) nằm trong `unsupported`.

## Mẫu số và độ tin cậy

- Mọi chỉ số chỉ cộng trên session thuộc repo có `.harnix/config.yaml`. Claude và Kiro cho thư mục làm việc; Antigravity không có, nên script đi ngược lên từ thư mục của file đã sửa hoặc đã đọc. Chỉ kết quả (có hay không) rời khỏi hàm kiểm tra, không có đường dẫn.
- Mỗi tỷ lệ có dạng `{ n, d, rate, confidence, ci, withinNoise }`; `rate` và `ci` là `null` khi `d` bằng 0. Từ 2.45.1 `ci` cũng là `null` (và `withinNoise` là `false`) khi `n` lớn hơn `d`: `replanSavesPerFinish` và `epicMembersPerCommand` là số đếm trên mỗi session chứ không phải tỷ lệ, nên khoảng Wilson của một tỷ lệ sẽ sai cho chúng. Từ 2.44.5 `ci` là khoảng tin cậy Wilson 95% (`{ low, high }`, `wilsonInterval` trong `scripts/audit/rates.mjs`) và `withinNoise` là `true` khi khoảng rộng hơn 0,3: hai tỷ lệ nằm trong cùng một khoảng như vậy không phân biệt được, nên không chốt cải tiến từ chênh lệch giữa chúng. `confidence` là `high` từ 30 quan sát, `medium` từ 10, `low` dưới 10. Tỷ lệ `failures` luôn `low` khi chưa đến một nửa lệnh `harnix` có kết quả đọc được; `repeatedReads` và `advisoryFollowed` là heuristic nên luôn `low`.
- Antigravity không ghi mã gọi, nên kết quả được ghép với lệnh theo thứ tự (kết quả `GENERIC` thứ i của một lượt gọi thuộc lệnh thứ i); Claude ghép theo `tool_use_id`, Kiro theo `toolCallId`.
- Dòng transcript hỏng hoặc lạ bị bỏ qua và đếm ở `unparsedLines`.
- Số liệu của một người dùng trên một máy: không suy ra cho mọi người dùng Harnix.

## Riêng tư

`--correlate` (từ 2.44.4) thêm vào mỗi agent khối `correlate`: với mỗi reference MUST (`harnix-plan:ready-review`, `harnix-plan:pre-ready-risk`, `harnix-plan:delegation`, `harnix-implement:brownfield`, `harnix-verify:evidence`), hai nhóm `loaded` và `notLoaded` gồm `sessions`, `failures`, `replanSaves`, `finishes`, `repeatedReads` (chỉ số đếm cộng trên các session Harnix, không đường dẫn hay nội dung). Đây là tương quan thô trên một máy, không phải nhân quả: session có nạp reference thường dài và phức tạp hơn. Từ 2.45.1 mỗi reference có thêm mảng `warnings` gồm nhãn đóng, không có chữ của session: `loaded-group-under-5-sessions` và `not-loaded-group-under-5-sessions` khi một nhóm dưới 5 session (quá nhỏ để đọc), và `loaded-identical-to:<reference khác>` khi nhóm `loaded` có đủ năm số đếm giống hệt nhóm `loaded` của reference đó (rất có thể là cùng các session, nên không phân biệt được reference nào có tác dụng). Mảng rỗng nghĩa là không có cảnh báo, không phải nghĩa là có nhân quả.

Khối `use` (từ 2.45.1, luôn có trong mỗi agent): `commands`, `flags` và `tools` đếm số lần mỗi lệnh public, mỗi cờ `harnix workflow` và mỗi tool của `harnix tool <tên>` được gọi, kèm `unused` liệt kê tên có số 0. Tên lấy từ danh mục đóng `scripts/audit/catalog.mjs` (`COMMANDS`, `WORKFLOW_FLAGS`, `TOOLS`; `catalog-drift.test.ts` chặn khi lệch với CLI và với registry của `harnix tool`), nên một tên ngoài danh mục không bao giờ thành khóa hay chuỗi trong báo cáo, và mục chưa dùng vẫn hiện số 0. Đếm theo chuỗi lệnh ở dòng lệnh (một cờ chỉ tính theo tên đầy đủ, `--init` không tính trong `--init-epic`), không đọc tham số; vì vậy một lệnh nằm trong chuỗi trích dẫn hay heredoc cũng bị tính, và số 0 ở một tool là bằng chứng mạnh hơn số lớn.

Loại lỗi (`errorKinds`) từ 2.44.4: `chained-tool` là lệnh `harnix` nằm trong chuỗi lệnh shell mà công cụ báo lỗi (pytest, build) nhưng kết quả không có `"ok":false`, nên không phải CLI từ chối; `cli-other` là CLI từ chối mà không rule nào gọi tên; `other` chỉ còn kết quả rỗng. Tỷ lệ `failures` vẫn đếm cả `chained-tool`, nên cao hơn số lần CLI thật sự từ chối. Từ 3.3.9, `"ok":false` không kèm `error` (test đỏ qua `run-summary`, finding của `precommit` hay `doctor`) không còn tính là lỗi; số `failures` từ bản này không so thẳng với các mốc đo trước.

`--repeats` thêm vào mỗi agent mảng `repeats`: khuôn lệnh shell lặp ở ít nhất 3 session Harnix (tối đa 10). Khuôn chỉ giữ tối đa 3 từ đầu của lệnh, mọi cờ, đường dẫn và giá trị thành `<arg>`; chuỗi nối bằng `&&`, `||`, `|`, `;` hoặc xuống dòng được tách từng đoạn, thân heredoc bị cắt, lệnh `harnix`, điều hướng, đọc thuần và cmdlet PowerShell bị bỏ qua. Đây là heuristic nên còn nhiễu; nó gợi ý việc đáng gói thành tool, và `harnix learning --suggest-tools` làm việc tương tự trên lệnh check của task. Đầu ra chỉ có số đếm (và các khuôn lệnh đã chuẩn hóa của `--repeats`). Không có đường dẫn, thư mục làm việc, nội dung lệnh, giá trị cờ, thông điệp lỗi, prompt subagent (adapter chỉ giữ một boolean "prompt có nhắc repo-map") hay tên skill ngoài danh mục. Với OpenCode, adapter mở `opencode.db` ở chế độ `readOnly` qua `node:sqlite` và chỉ đọc các cột cần thiết; không ghi, không chạy tiến trình, không mạng. Thông điệp lỗi của `harnix` được ánh xạ về một loại trong danh sách đóng (`flag-combination`, `plan-checklist`, `ready-gate`, `check-command`, `criterion-coverage`, `check-inputs`, `contract-revision`, `init-arguments`, `task-state`, `not-found`, `validation`, `lock-timeout`, `timeout`, `shell`, `workflow-other`), không khớp thì là `other`; chuỗi thô không được giữ. `test/workflow/audit/privacy.test.ts` dựng transcript có secret, đường dẫn và thông điệp lạ và khẳng định đầu ra sạch, và mã nguồn không dùng API ghi, tiến trình hay mạng.

## Chỉ số

| Chỉ số (`rates`) | Nghĩa | Mức đo |
| --- | --- | --- |
| `preflightBeforeEdit` | session sửa file sản phẩm đã chạy `workflow --preflight` trước lần sửa đầu | M |
| `taskForEdit` | session sửa file sản phẩm có ghi trạng thái task | M |
| `reviewBeforeFinish` | session `--finish` đã nạp `harnix-review` hoặc đã chạy một subagent reviewer (loại có tên chứa `review` hoặc `test-analyzer`) trước đó; adapter chỉ giữ boolean `isReviewer` | M |
| `editedBeforeAnySkill` | session sửa file sản phẩm (không tính `.harnix/`, thư mục `docs/` hay file `.md`, vì sửa tài liệu là Bypass) trước khi nạp bất kỳ skill nào; đọc `skills/harnix-*/SKILL.md`, `disclose_context` của Kiro, tool `skill_harnix-*` của Antigravity và việc Kiro tự nạp steering `harnix.md` (record `steering_inclusion`) đều tính là đã nạp | M |
| `briefWrites` | lệnh ghi `harnix workflow` có `--brief` | D |
| `inspectShare` | lệnh `--inspect` hoặc `--full` trên tổng lệnh `harnix` | D |
| `failures`, `resultCoverage` | lệnh `harnix` thất bại, và tỷ lệ lệnh có kết quả đọc được | R |
| `repoMapShare` | `harnix repo-map` so với tìm kiếm đệ quy: lệnh (`grep -r`, `rg`, `Select-String`, `git grep`) và công cụ tìm kiếm gốc (Claude `Grep`/`Glob`, Kiro `grep_search`/`file_search`, Antigravity `grep_search`) | D |
| `repeatedReads` | lần đọc lại cùng một file với cùng dải dòng (`offset:limit` của Claude và Kiro, `StartLine:EndLine` của Antigravity); đọc phân trang khác dải không tính, và mọi session con của một session dùng chung một bộ đếm riêng, tách khỏi session chính (heuristic) | M |
| `truncatedLoads` | lần nạp skill hoặc reference có pipe vào `head`/`tail`/`sed`/`Select-Object`/`more` (không phân biệt hoa thường) mà kết quả đọc được **không** kết thúc bằng dòng `-- end of skill --` (từ 2.46.0-dev.2; trước đó mọi pipe đều bị tính là cắt, nên số cũ như 84% đếm cả pipe mà đầu ra vẫn đủ và **không so được** với số mới; từ 2.44.4 thêm `sed`) | D |
| `cutPipeLoads` | lần thấy pipe cắt vào một lần nạp skill mà không có kết quả đọc được để phán xét (từ 2.46.0-dev.2; đếm pipe đã thấy, không khẳng định đã cắt) | D |
| `triggers.<id>` | reference "MUST" đã được nạp trước thời điểm kích hoạt (`ready-review`, `pre-ready-risk` ở `ready/ready --reviewed`; `brownfield` ở lần sửa file sản phẩm đầu; `evidence` ở `--evidence`). Mẫu số của `ready-review` và `pre-ready-risk` là lần `ready/ready --reviewed` không `--dry-run`; cờ `--reviewed` chỉ task Full cần, nên mẫu số vốn là task Full (2.44.4). | M |
| `advisoryFollowed` | kết quả `harnix` nêu một skill và skill đó được nạp trong 5 lệnh kế tiếp (heuristic, không phải quan hệ nhân quả) | M |
| `subagentPromptHasRepoMap` | prompt gọi subagent (`task`/`Task`/`Agent`) có nhắc `repo-map`; adapter chỉ giữ boolean, không giữ prompt | D |
| `childRepoMapShare` | trong session con, `harnix repo-map` so với tìm kiếm đệ quy. Session con là `parent_id` của OpenCode và, từ 2.41.8, các file `<session>/subagents/agent-*.jsonl` của Claude (đọc cùng session cha; sửa file của session con không tính vào chỉ số tuân thủ). Kiro và Antigravity chưa có transcript riêng cho session con | D |
| `symbolSearchShare` | trong các tìm kiếm có biết hình dạng, phần mà `harnix repo-map --refs` trả lời được: mẫu là một định danh hoặc nhiều định danh nối bằng dấu gạch đứng. Hình dạng của lời gọi gốc (Claude `Grep`; `Glob` liệt kê file nên không có hình dạng và không vào mẫu số) và của lệnh shell (`grep -r`, `rg`, `Select-String`, `git grep`) chỉ rời bộ đọc dưới dạng tên đóng `symbol`, `multiSymbol`, `path` hoặc `text`, không bao giờ là mẫu. Các nền tảng khác chưa có hình dạng của lời gọi gốc, chỉ có lệnh shell (từ 2.44.0) | M |
| `wholeSourceReadShare` | trong các lần `Read` file mã nguồn (đuôi `.ts`, `.cs`, `.py`, `.rs`, ...), phần không có `offset` hay `limit`; luôn `low` vì đọc cả file đôi khi đúng (từ 2.44.0) | M |
| `epicMembersPerCommand` | số `--member` trung bình trên mỗi lệnh `workflow --init-epic` | D |

Mức đo: D thấy ngay trên dòng lệnh; R cần kết quả công cụ; M đo một phần (heuristic); K không đo được. `counters` còn có số lệnh lỗi thời (`staleCommands`: lệnh đã gỡ như `roadmap`, `--audit-ready`), `unknownSkills`, `unknownReferences`, `resultChars`, `bigResults` (kết quả trên 20.000 ký tự), `workflowMdReads`, `mainBulkReads` (file đọc bởi session chính, không phải session con) và `delegationRefLoaded` (số lần nạp `harnix skill harnix-plan --reference delegation`). Danh mục đầy đủ mọi lệnh, cờ workflow, skill và reference kèm mức đo nằm ở `scripts/audit/catalog.mjs`; `test/workflow/audit/catalog-drift.test.ts` lỗi khi thêm cờ, skill, reference hay lệnh mà quên danh mục.

Giới hạn đã biết: `brownfield` kích hoạt ở mọi lần sửa file sản phẩm đầu tiên, kể cả tạo file mới (skill chỉ bắt buộc khi sửa file có sẵn), nên tỷ lệ thấp hơn thực tế; `failures` tính cả lệnh shell hỏng quanh `harnix` (loại `shell`, `timeout`); một lần chạy trên 20–40 session chỉ là điểm xuất phát. Với OpenCode, cả `opencode.db` là một nguồn nên các session được cộng chung thành một `sampleSize`; `--since` lọc theo `time_updated` của từng session còn `--limit` không cắt số session bên trong DB (adapter chỉ đọc tối đa 50 session mới nhất và 2.000 part mỗi session), chỉ session nằm trong repo có `.harnix/config.yaml` mới được tính, và một DB WAL lớn mở read-only không được thì adapter trả rỗng thay vì lỗi.

Sửa phép đếm (2.49.0): ba số trước bản này **không so được** với số mới. `hookReminders.PreToolUse` luôn đếm 0 vì chữ nhắc nằm trong JSON ở `stdout` còn `content` rỗng; nay đọc `additionalContext` của `stdout` trong record `hook_success`, và bỏ record `hook_additional_context` đi kèm để không đếm đôi. `repeatedReads` và `wholeSourceReads` của Antigravity bị thổi phồng vì `read_file` mất dải `StartLine:EndLine`. `replanSaves` đếm cả lần sửa nghĩa vụ kèm `--reason` khi task còn `planning`; nay lần sửa có kết quả đầu tiên báo `checkpoint: planning` không được tính; lần replan báo `checkpoint: replan` (dù `status` là gì) và lần sửa không có kết quả đọc được vẫn được tính.

Mốc trước khi chuyển lời nhắc (2.49.0), đo tuần 15 đến 22/12/2026, dùng để so sau: prompt subagent của Claude có `harnix repo-map` 0/162; reference `harnix-implement:brownfield` nạp kịp 3/9 (tuần trước đó 0/7), `ready-review` 4/6, `pre-ready-risk` 4/6; chưa session nào nạp `harnix-security-lens`, `harnix-sequential-thinking`, `harnix-migration-safety`, `harnix-arch-review`, `harnix-bugfix-preserve`; 19/54 reference được nạp trong 4 tuần; tỷ lệ `repo-map` của Claude đi ngang khoảng 7 đến 11%. Cỡ mẫu nhỏ, đọc kèm `ci`.

Giới hạn đo còn lại (2.41.8): Claude ghi mỗi `tool_use` ở cả record `assistant` lẫn các record `api-request`, `api-request-blob`, `api-request-shape`; adapter chỉ đọc record `assistant` (id duy nhất) nên không phải khử trùng. Kiro đếm subagent bằng record `sub_agent_start`, không đếm `orchestrate_subagent` riêng (tránh đếm đôi, chưa kiểm được quan hệ hai loại); Kiro và Antigravity chưa có transcript riêng cho session con nên `childRepoMapShare` chỉ có ở Claude và OpenCode. Kiro tự nạp steering nên "chưa nạp skill" chỉ còn là chỉ báo yếu của Kiro. Loại reviewer nhận ra qua tên (`review`, `test-analyzer`): một tên khác không được tính. Mọi file `.md` và thư mục `docs/` bị loại khỏi "file sản phẩm" theo quy tắc Bypass của sửa tài liệu, nên sửa một `SKILL.md` hay template `.md` của chính repo Harnix cũng không được tính là sửa sản phẩm. Chỉ số tuân thủ (preflight, task, finish, review) bỏ qua sự kiện của session con, và file subagent bị chặn ở 200 file mỗi session, mỗi file tối đa 64 MiB, và không bị lọc theo `--since` riêng (chỉ file chính bị lọc). `Codex` không có thư mục `sessions/` trên máy đã đo nên vẫn `unverified`, và Cursor không hỗ trợ. Số của lần chạy 2026-12-07 trở đi KHÔNG so trực tiếp với lần chạy đầu: bộ đo đã nhận thêm công cụ gốc (tìm kiếm, đọc, subagent), nên mẫu số và số session đã đổi (Antigravity từ 21 lên 60 session Harnix vì nhận được thêm file đã sửa và đã đọc). Muốn so sánh thì chạy lại cả hai bộ đo trên cùng dữ liệu.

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

## Đo lại sau khi sửa bộ đo (2026-12-07, 2.41.8, `--repo-only --limit 60`)

Task `audit-instrument-accuracy`. Số đếm, một máy; các số trong ngoặc là số của bộ đo cũ trên cùng dữ liệu. Phần lớn số đáng lo của lần chạy đầu là điểm mù của bộ đo, không phải bằng chứng agent làm sai. Một kết luận trung gian sai (bản lặp `tool_use` 1,84 lần) đã bị bác: bản lặp chỉ nằm ở record `api-request*` mà adapter vốn bỏ qua.

| Chỉ số | Claude Code (40) | Antigravity (60) | Kiro (60) |
| --- | --- | --- | --- |
| `editedBeforeAnySkill` | 13/25 (19/29) | 16/32 (10/17) | 6/40 (42/49) |
| `reviewBeforeFinish` | 3/14 (0/14) | 2/16 (0/10) | 1/14 (0/14) |
| `repeatedReads` | 23/818 (98/436) | 878/4931 (724/1866) | 60/2079 (704/1910) |
| `repoMapShare` | 242/1656 (229/829) | 92/996 (69/487) | 24/2421 (24/1174) |
| `subagentPromptHasRepoMap` | 28/62 (19/53) | 1/14 (không đo) | 0/71 (không đo) |
| `childRepoMapShare` | 6/496 (không đo) | không có | không có |
| `delegationRefLoaded` | 1 (0) | 0 | 0 |
| `failures` | 121/1078 (118/1033) | 42/1019 (39/543) | 215/1215 (215/1196) |

Đọc kết quả: (1) Kiro không còn là agent "sửa file trước khi nạp skill" (6/40): nó tự nạp steering. (2) Review thật có xảy ra (subagent reviewer) nhưng vẫn chỉ ở 1 đến 3 trên mỗi 14 đến 16 session có finish. (3) Subagent của Kiro (71 lần) không bao giờ nhắc `repo-map`, và session con của Claude hầu như không dùng `repo-map` (6 trên 496 lần tìm kiếm). (4) Tỷ lệ lỗi `harnix` không đổi vì phần này của bộ đo không đổi. Các số này là điểm xuất phát mới cho `--since` và `--compare`; chỉ chốt cải tiến từ chỉ số có `confidence` cao hoặc trung bình.

## Hình dạng tìm kiếm và hook (2026-12-10, 2.44.0, Claude Code, `--since 2026-12-10`)

Task `repo-map-agent-adoption`. Bộ đo thêm `symbolSearchShare`, `wholeSourceReadShare` và bộ đếm `searchShapes`, `sourceReads`, `wholeSourceReads`, `hookReminders` (số đếm theo tên sự kiện của các record `hook_success` mà đầu ra bắt đầu bằng `Harnix`). Số mới không so trực tiếp với các bảng trên: định nghĩa `repoMapShare` không đổi nhưng mẫu khác.

| Chỉ số | Giá trị | Ghi chú |
| --- | --- | --- |
| `repoMapShare` | 24/281 (8,5%, cao) | trước khi cài hook: 23/452 (5,1%) |
| `symbolSearchShare` | 51/257 (19,8%, cao) | định danh đơn 20, nhiều định danh 31, đường dẫn 11, văn bản tự do 195 |
| `wholeSourceReadShare` | 26/52 (50%, thấp) | heuristic |
| `hookReminders` | `UserPromptSubmit` 2, `PreToolUse` 0 | hook được cài giữa session; Claude Code nạp hook khi session bắt đầu nên chưa session nào có `PreToolUse` |

Đọc kết quả: (1) cỡ mẫu sau khi cài hook là 6 session Harnix, một phần lớn là session đã dùng `repo-map` có chủ ý, nên 8,5% không chứng minh hook có tác dụng; cần ít nhất 10 session mới bắt đầu sau khi cài (`PreToolUse` lớn hơn 0) rồi chạy lại cùng lệnh. (2) Chỉ khoảng một phần năm các tìm kiếm là định danh mà `--refs` trả lời được; ba phần tư còn lại là văn bản tự do mà `repo-map` không tìm theo. Mở rộng `pretoolHintFor` sang văn bản tự do sẽ nhắc sai chỗ, nên chưa có cơ sở mở rộng hook; khoảng trống nằm ở chỗ hook chưa chạy, không ở hình dạng mẫu.

## Sổ vấn đề

Audit sau chỉ đọc session ghi từ mốc đợt trước (`--since <ngày mốc>`), gồm cả repo khác (không dùng `--repo-only` cho phần đọc định tính), rồi đối chiếu từng phát hiện với sổ này trước khi lên task. Một mục đã có trong sổ chỉ mở lại khi log ghi sau bản sửa vẫn còn lỗi, hoặc có bằng chứng mới làm đổi quyết định. Cuối đợt, cập nhật mốc và sổ. Sổ chỉ ghi số đếm, bí danh và nhận xét; không chép prompt, mã hay đường dẫn của repo khác.

Mốc đợt gần nhất: 30/12/2026.

### Đã sửa

| Vấn đề | Phiên bản |
|---|---|
| `harnix tool` không chạy được lệnh con khi PowerShell bỏ `--`; `repo-map --workspace --refs`; `--criterion --waive` | 3.3.9 |
| Lỗi CLI không nêu cách sửa (cờ lệnh con trước `--`, cờ gõ sai, `--input` có dấu `+`, `--add-criterion`, `--refs file:symbol`, ví dụ của `--init-epic`); `--member` thiếu `cwd`, `command` | 3.4.0 |
| Đọc PDF (đã hoãn đợt 26/12 vì cần thêm thư viện) | 3.4.0 |
| Không tra được symbol chỉ có trên ref khác (`repo-map --ref`) | 3.4.0 |
| `session-report` không đếm skill nạp qua CLI và không tách lỗi harnix; learning của vùng khác vẫn được chèn; advisory nêu epic cũ | 3.4.0 |

### Đã hoãn

| Vấn đề | Lý do |
|---|---|
| Đọc SQLite | chưa đủ repo cần (26/12) |
| Gắn epic cho task đã tạo (`--promote-to-epic`) | trái luật không gắn epic hồi tố; chờ người dùng |
| `repo-map` chậm 12 đến 15 giây | không tái hiện ở repo này (0,5 đến 2 giây); cần số đo trên repo lớn |

### Đã bác

| Vấn đề | Lý do |
|---|---|
| Tự sinh slug từ tiêu đề có dấu | ID là tiếng Anh, chữ bỏ dấu không phải slug |
| Lệnh `--purge-cancelled` | đã có `harnix archive --task`; xóa tay được khi người dùng yêu cầu (3.3.12) |
| Sửa file bằng script, đặt biến môi trường trước lệnh, chờ subagent bằng `sleep` | thói quen của model hoặc máy, không thuộc Harnix (26/12) |
