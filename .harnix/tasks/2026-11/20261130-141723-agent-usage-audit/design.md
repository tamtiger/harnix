# Thiết kế audit đo cách agent dùng Harnix (khảo sát và quy tắc)

Nguồn cho prd.md và plan.md. Quyết định của người dùng 2026-11-30: giữ là script, đổi tên thành audit-agent-usage.mjs, bump 2.41.1, một task thay cho epic, cho đọc cwd và kết quả công cụ, cải tiến ở task riêng. Dữ liệu khảo sát lấy ngày 2026-11-30, 40 phiên mới nhất mỗi agent trên máy này. Mọi con số là số đếm, không chứa đường dẫn hay nội dung prompt.

## 1. Phát hiện từ dữ liệu thật

Công cụ: `scripts/audit-skill-usage.mjs --limit 40` và hai script khảo sát tạm trong `.harnix/tmp/` (không commit). Lưu ý phạm vi: Codex 0 phiên, OpenCode và Cursor chưa đọc được.

| Chỉ số (40 phiên) | Claude Code | Antigravity | Kiro |
| --- | --- | --- | --- |
| Phiên có chạy lệnh `harnix` | 21 | 22 | 18 |
| Phiên có tạo task (`--init`) | 9 | 7 | 6 |
| Lệnh `harnix workflow` | 708 | 611 | 1151 |
| Lệnh ghi có `--brief` | 621/640 (97%) | 468/530 (88%) | 757/955 (79%) |
| Gọi `--inspect` hoặc `--full` | 4 | 4 | 41 |
| Nạp skill (`harnix skill`) | 98 lệnh | 27 | 35 |
| Nạp skill bị cắt bằng pipe | 36 | 0 | 6 |
| Phiên sửa code không có preflight | 9 | 4 | 3 |
| `repo-map` so với lệnh grep-kiểu | 192 / 1608 | 82 / 647 | 7 / 818 |
| Đọc `workflow.md` | 21 | 16 | 18 |

Ghi chú diễn giải (suy luận, kèm cơ sở):

1. **Mẫu số đang sai.** "Phiên không nạp skill nào" là 30/40 ở cả Claude và Antigravity, nhưng chỉ khoảng một nửa số phiên chạy `harnix` (repo không dùng Harnix, hoặc phiên hỏi đáp). Chỉ số hiện tại bị thổi phồng. Cần lọc phiên theo "repo có `.harnix/config.yaml`" trước khi tính tỷ lệ. Việc lọc đọc cwd của phiên và kiểm tra tồn tại trên đĩa, không in cwd.
2. **Số đo Kiro trước đây thiếu.** Lần audit đầu (12 phiên) thấy 0 lần nạp skill qua CLI; với 40 phiên Kiro có 35 lệnh `harnix skill`. Nhận định "Kiro không nạp skill" bị bác bỏ, cỡ mẫu 12 quá nhỏ. Bài học: mọi chỉ số phải kèm số phiên mẫu và khoảng tin cậy thô.
3. **Kiro còn dùng hướng dẫn cũ.** Có `--audit-ready` (1), `roadmap` (2), `--snapshot` chạy tay (195) và các skill không tồn tại `harnix-check`, `harnix-finish-work`, `harnix-brainstorm`. Dấu hiệu steering hoặc skill đã cài của Kiro lỗi thời so với CLI hiện tại. Đây là tín hiệu để `doctor` hoặc `update --global` nhắc.
4. **Điều hướng mã.** Claude dùng `repo-map --refs` 85 lần và `--outline` 67 lần, nhưng Kiro chỉ 7 lần `repo-map` so với 818 lệnh grep-kiểu (đếm cả `grep`/`rg`/`Select-String` nên là cận trên). Hook PreToolUse nhắc repo-map chỉ có trên Claude Code, nên Kiro và Antigravity không có lực kéo nào ngoài văn bản steering.
5. **Lệnh lỗi (chỉ đo được ở Claude, vì cần `tool_result`).** 87 trên 1349 kết quả `harnix` có `ok:false` (6,4%). Nhóm lỗi đứng đầu là tổ hợp cờ sai: `--body` với `--format compact` (6), `--brief` với `--tick` (4), `--add-criterion` thiếu `--check` (5), `--task` chỉ đi với `--transition` (2), `--workspace`/`--source-only` đi sai chế độ (4). Kế tiếp là cổng nội dung: checklist `plan.md` chưa 100% khi vào verifying (4), command run-check khác command đã khai báo (4), phủ tiêu chí không hợp lệ (4).
6. **Đọc `workflow.md` 16–21 lần trong 40 phiên** (mỗi phiên có Harnix đọc khoảng một lần; đúng quy tắc "một lần mỗi phiên", không thấy lãng phí rõ).
7. **Trùng tên.** `harnix audit` đã là lệnh kiểm một task (`src/commands/audit.ts`). Công cụ đo cách dùng phải tên khác để khỏi nhầm.

## 2. Danh mục tính năng và khả năng đo

Mức đo: Đ = đo được từ lệnh trong transcript; R = cần đọc kết quả công cụ (`tool_result`); M = đo một phần; K = không đo được.

| Nhóm | Tính năng | Dấu vết | Mức |
| --- | --- | --- | --- |
| Lệnh công khai | `status` (`--summary/--criteria/--checks/--explain/--task`), `epic`, `resume`, `pause`, `verify-plan`, `doctor`, `learning`, `archive`, `skill` | dòng lệnh | Đ |
| Skill | `harnix skill <tên>` (`--raw/--reference/--suggest`); công cụ `Skill` của Claude | lệnh hoặc tool_use; có footer `-- end of skill --` ở kết quả | Đ; đọc đủ hay bị cắt: R |
| Reference | từng `--reference <topic>` | lệnh | Đ |
| Điều hướng | `repo-map --query/--refs/--outline/--tests/--impact`, so với grep | lệnh | Đ |
| Workflow ghi | `--init`, `--init-epic`, `--set-*`, `--add-*`, `--transition`, `--run-check(s)`, `--criterion --met`, `--finish`, `--scaffold-docs` | lệnh và cờ | Đ |
| Workflow thành công hay lỗi | `ok:false`, mã lỗi, hint | `tool_result` | R (Claude đã có; Antigravity và Kiro chưa xác minh) |
| Thứ tự và trật tự | preflight trước sửa code; transition theo thứ tự; có dừng ở await | thứ tự sự kiện, nhưng "dừng ở await" cần lượt người dùng | M |
| Hook context | khối context được chèn | không nằm trong transcript tool call | K (trừ khi transcript lưu hook output) |
| Advisory (`notice:`, hint) | in ra stderr | `tool_result` | R; "agent có làm theo" là M (heuristic N lượt sau) |
| Học tập (`learned.md`) | rule được nạp | không có dấu vết riêng | K |
| Bỏ qua việc đáng lẽ phải làm | không tạo task, không review, không exercise | thiếu sự kiện | M (chỉ nghi ngờ, không chứng minh) |
| Token | độ dài kết quả `harnix` | `tool_result` | R, xấp xỉ theo số ký tự |

Phạm vi agent: Claude Code (đầy đủ Đ và R), Antigravity và Kiro (Đ; R cần xác minh định dạng kết quả), Codex (chưa có phiên để xác minh), OpenCode (SQLite, cần module native nên hoãn), Cursor (không có transcript đọc được, hoãn).

## 3. Chỉ số đề xuất, xếp theo giá trị trên chi phí

1. **Tuân thủ quy trình có mẫu số đúng** (cao/thấp): tỷ lệ phiên sửa code trong repo Harnix mà có preflight trước lần sửa đầu; tỷ lệ phiên sửa code có task; tỷ lệ finish đi kèm review. Âm tính giả: phiên Bypass hợp lệ bị tính là vi phạm, nên tách theo loại thay đổi (docs-only không tính).
2. **Tỷ lệ lệnh `harnix` lỗi và cụm lỗi lặp** (cao/thấp): theo "loại lỗi" lấy từ danh sách đóng các thông điệp lỗi trong mã nguồn, không in thông điệp thô. Chỉ rõ cặp cờ hay bị dùng sai.
3. **Lệnh/skill lỗi thời** (cao/thấp): lệnh đã gỡ (`--audit-ready`, `roadmap`), skill không tồn tại, cờ không có trong `--schema`. Báo agent nào mang hướng dẫn cũ.
4. **Dùng `--brief`, `--inspect`** (trung bình/thấp): chi phí token do đọc cả task.
5. **Điều hướng mã**: `repo-map` so với grep kiểu symbol; đọc lại cùng file (cần tool đọc file nên chỉ Claude): đo qua `Read` lặp cùng đường dẫn (không in đường dẫn).
6. **Nạp skill theo điều kiện MUST** (cao/cao): khi có sự kiện kích hoạt (vào `ready` ở task Full, sửa theo brownfield, phát hiện mới) có nạp reference đúng trước đó không. Cần bảng kích hoạt tương ứng với `must-load-triggers.test.ts`.
7. **Nạp skill trước hay sau khi sửa file; nạp bị cắt**: đã có phần cắt; thêm thứ tự.
8. **Hiệu quả token**: tổng ký tự kết quả `harnix` mỗi phiên, phiên vượt ngưỡng, số kết quả lớn bất thường.
9. **Theo dõi advisory**: sau một `notice:` có hành động tương ứng trong 5 lượt không (M, cần tránh khẳng định nhân quả).
10. **Bằng chứng**: `--run-check` so với chạy lệnh kiểm tay; check lỗi lặp; `harnix-exercise` có chạy thật không.

## 4. Thiết kế triển khai

Quyết định đề xuất (cần duyệt, xem mục 7):

- **Giữ là script, không thêm lệnh `harnix`.** Lý do: transcript là dữ liệu riêng của agent khác, công cụ này là việc của người bảo trì Harnix chứ không phải người dùng cuối; ràng buộc một bin và không thêm bề mặt công khai; script không được phát hành cùng gói.
- **Đổi tên** `scripts/audit-skill-usage.mjs` thành `scripts/audit-agent-usage.mjs` (tên cũ đã quá hẹp, và tránh nhầm với `harnix audit`). Giữ tên cũ như một dòng chuyển tiếp trong một bản phát hành rồi xóa.
- **Cấu trúc:** `scripts/audit/adapters/{claude,antigravity,kiro,codex}.mjs` (mỗi adapter trả cùng một dạng sự kiện: `command`, `edit`, `result`, kèm thứ tự), `scripts/audit/catalog.mjs` (danh mục tính năng), `scripts/audit/metrics/*.mjs` (mỗi nhóm chỉ số một file), `scripts/audit/report.mjs` (tổng hợp, so sánh). Mỗi file có test riêng ở `test/workflow/audit/`.
- **Đầu ra:** một dòng JSON ổn định có `schemaVersion`, khối riêng cho từng agent, `sampleSize` và `denominator` bên cạnh mọi tỷ lệ, `confidence: "high|medium|low"` theo cỡ mẫu và theo việc agent có đọc được `tool_result` hay không.
- **Riêng tư:** không in đường dẫn, cwd, nội dung lệnh hay thông điệp thô. Thông điệp lỗi được ánh xạ về mã loại lỗi trong danh sách đóng; không khớp thì tính là `other`. Test khẳng định đầu ra không chứa chuỗi đường dẫn nhập vào.
- **Chống lệch:** `catalog.mjs` là dữ liệu, một test so với `WORKFLOW_ACTIONS`, thư mục `src/skills/*` và danh sách reference để lỗi khi thêm cờ/skill mà quên cập nhật danh mục.
- **Tổng hợp:** `--since <YYYY-MM-DD>`, `--repo-only` (lọc phiên theo repo Harnix, đọc đĩa cục bộ), `--compare <file.json>` đọc một kết quả cũ do người dùng lưu (script không tự ghi file lịch sử), `--format json|markdown`.
- **Agent chưa đọc được:** OpenCode và Cursor ghi vào `unsupported` kèm lý do; Codex tiếp tục `unverified` cho đến khi có phiên thật; adapter mới chỉ vào khi có mẫu transcript thật.

## 5. Từ số liệu đến cải tiến

Quy tắc ra quyết định (ngưỡng là điểm khởi đầu, chỉnh sau khi có hai lần đo):

| Tín hiệu | Ngưỡng | Cải tiến | Cần duyệt |
| --- | --- | --- | --- |
| Lệnh/skill/cờ lỗi thời xuất hiện ở một agent | > 0 | `doctor` thêm finding nhắc `update --global` cho agent đó; xem lại bản cài | Có (đổi doctor) |
| Cùng một cụm lỗi tổ hợp cờ | ≥ 3 lần hoặc ≥ 2% kết quả | thêm hoặc sửa `hint` của lỗi đó; nếu hợp lý thì cho phép tổ hợp | Không (hint), Có (đổi hành vi cờ) |
| `--inspect`/`--full` | > 10% lượt đọc task | siết câu token economy hoặc thêm hint ở preflight | Có (khối luôn nạp có trần token) |
| `repo-map` thấp so với grep kiểu symbol | repo-map < 10% | đưa hướng dẫn vào steering của agent không có PreToolUse; cân nhắc hook tương đương nếu agent hỗ trợ | Có |
| Skill/reference MUST không nạp khi kích hoạt | > 30% | viết lại điều kiện hoặc thêm advisory đúng lúc | Không (advisory), Có (đổi skill) |
| Sửa code không preflight (có mẫu số đúng) | > 10% | siết hook context hoặc câu route | Có |

Ba ví dụ từ dữ liệu thật:

1. Kiro `--audit-ready`, `roadmap`, ba skill không tồn tại. Hành động: thêm finding `doctor` "agent mang hướng dẫn cũ" và nhắc `harnix update --global`; đo lại sau khi người dùng cập nhật.
2. `--brief` với `--tick` (4 lần lỗi ở Claude). Hành động: cho `--tick` nhận `--brief` hoặc in hint nêu cách dùng đúng; đây là sửa hint nhỏ, chi phí thấp.
3. Kiro `--inspect` 41 lần so với 4 ở hai agent kia. Hành động: kiểm xem cài đặt Kiro có câu token economy mới chưa (liên quan ví dụ 1), nếu có thì siết nội dung.

Phân loại theo chi phí/tác động: (a) sửa hint và test thuần, thấp chi phí, làm trong epic kế tiếp; (b) thêm finding doctor, trung bình, cần duyệt vì AGENTS.md ràng buộc mức warning; (c) đổi khối luôn nạp hoặc trần token, cần duyệt rõ và không nâng trần.

## 6. Quyết định đã chốt
1. Giữ là script trong `scripts/`, không thêm lệnh `harnix`; đổi tên thành `scripts/audit-agent-usage.mjs`, tên cũ là lời chuyển tiếp.
2. Một task Full (không epic), phiên bản 2.41.1.
3. Cho đọc `cwd` (để kiểm tra `.harnix/config.yaml`, không in) và đọc kết quả công cụ (chỉ phân loại, không giữ chuỗi thô).
4. Cải tiến theo mục 5 nằm ở task `20261130-141734-audit-driven-improvements`, làm sau khi có lần chạy đầu của công cụ này.
