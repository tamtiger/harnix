# PRD: Đo đúng skill bị cắt đuôi và nhắc repo-map ở chỗ còn im lặng

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

Báo cáo audit 3 ngày cho `truncatedLoads` 90/107 (84%, confidence cao) và 11 lần đọc transcript thấy `harnix skill ... | head`. Nhưng đo thực tế cho thấy số này thổi phồng mất mát:

- 4 skill chính chỉ 4.880 đến 7.656 ký tự (`harnix-plan` 6.810, `harnix-implement` 7.656, `harnix-verify` 7.236, `harnix-review` 4.880), nên `head -c 9000` không cắt chúng; chỉ `head` trần (10 dòng, khoảng 340 ký tự của `harnix-plan`) cắt thật.
- `scripts/audit/metrics/skills.mjs:7` (`CUT_AFTER_SKILL`) đếm mọi pipe vào `head|tail|sed|Select-Object|more` bất kể đầu ra có bị cắt không, và phân biệt hoa thường trong khi hook (`src/commands/pretool-hint.ts:63-80`) không phân biệt.
- Dòng `-- end of skill --` (`src/commands/skills.ts:119`) chỉ in ở dạng `--raw`; một tool_result thiếu dòng đó là dấu hiệu cắt chính xác.
- Hook nhắc repo-map im lặng với `git grep <định danh>` (hook chỉ nhận `grep` và `rg`, `pretool-hint.ts:141-143`).

Không đo đúng thì không biết có đáng đổi skill hay không (trần token của `harnix-plan` đã chạm 1700, `skillListing` đã 546/520).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Định nghĩa lại `truncatedLoads` theo dấu `-- end of skill --` trong kết quả; thêm bộ đếm `cutPipeLoads` cho số lần thấy pipe.
  - Test chặn lệch danh sách lệnh cắt giữa hook và audit; audit không phân biệt hoa thường.
  - Nhánh `git grep` trong hook PreToolUse (claude).
  - Cập nhật `docs/AGENT_USAGE_AUDIT.md`.
- **Out-of-Scope (Non-Goals)**:
  - Rút gọn skill, thêm tiêu đề kích thước ở đầu `--raw`, đổi `SKILL_END_MARKER` (decision `d-no-shorten`).
  - Nhắc cho `sed -n` hoặc `cat file | head` (cần trạng thái giữa các lệnh, hook không giữ trạng thái).
  - Đổi các tỷ lệ khác của audit hay schema báo cáo (chỉ thêm bộ đếm `cutPipeLoads`).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Với một lần nạp 'harnix skill <tên> --raw' có kết quả đọc được, counters.truncatedLoads chỉ tăng khi kết quả không chứa dòng '-- end of skill --'; một lần nạp có pipe vào head mà kết quả vẫn kết thúc bằng dòng đó không được tính là bị cắt, và một lần nạp không có kết quả đọc được tăng counters.cutPipeLoads (số lần thấy pipe) chứ không tăng truncatedLoads.
- **ac-2**: Một test đọc danh sách lệnh cắt ('head', 'tail', 'sed', 'Select-Object', 'more' không phân biệt hoa thường) từ scripts/audit/metrics/skills.mjs và từ src/commands/pretool-hint.ts và thất bại khi hai danh sách khác nhau; audit đếm 'select-object' viết thường là một lần cắt.
- **ac-3**: Hook PreToolUse (nền tảng claude) in một dòng nhắc 'harnix repo-map --refs' khi lệnh Bash là 'git grep <một định danh>' (≥3 ký tự, như 'rg'), và im lặng với 'git grep' nhiều từ, regex hoặc ngoài dự án Harnix đã khởi tạo; exit code 0 và không chạy tiến trình nào.
- **ac-4**: docs/AGENT_USAGE_AUDIT.md nêu định nghĩa mới của truncatedLoads và cutPipeLoads, và ghi rằng số truncatedLoads của báo cáo trước 2.46.0-dev.2 (như 84%) đếm cả pipe vào head mà đầu ra vẫn đủ nên không so trực tiếp được; test docs của dự án vẫn xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- `scripts/audit` chỉ đọc: không thêm API ghi file, tiến trình hay mạng (`test/workflow/audit/privacy.test.ts` chặn); báo cáo vẫn chỉ có số đếm.
- Hook không chạy lệnh, không ghi file, không mạng; không giữ trạng thái; im lặng ngoài dự án đã khởi tạo.
- `scripts/audit/catalog.mjs` phải liệt kê mọi cờ, lệnh, tool (catalog-drift chặn); không thêm cờ workflow mới ở member này.
- Không đổi trần token (`token-budgets.json`) và không sửa `SKILL.md` (nên không động tới `instruction-budget`).
- Số `truncatedLoads` sau thay đổi không so trực tiếp với báo cáo trước 2.46.0-dev.2.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions

| Giả định | Trạng thái | Tác động nếu sai |
| --- | --- | --- |
| tool_result của Claude giữ nguyên dòng cuối của đầu ra `--raw` | assumed | Marker không đáng tin; stop condition của risk `r-baseline-shift`, replan; kiểm bằng fixture và một lần chạy audit thật khi GREEN |
| Adapter audit cung cấp text của result cho metric `skills` (event `result` có `text`, `callId`) | validated (event kind `result` có `text`, `callId`; `scripts/audit/metrics/cli.mjs` đã dùng) | Không |
| Hook đã nhận diện cả `Select-Object` không phân biệt hoa thường (`pretool-hint.test.ts:196-230`) | validated (subagent đọc test) | Không |
| `git grep` là dạng agent dùng để tìm symbol | assumed (chưa thấy trong 3 session; chỉ là lỗ hổng phủ của hook) | Nhánh thừa; bỏ theo risk `r-hook-noise` |
