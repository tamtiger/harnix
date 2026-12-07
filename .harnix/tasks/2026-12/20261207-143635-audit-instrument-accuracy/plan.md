# Implementation Plan: Sửa độ chính xác bộ đo audit agent (adapter, subagent, chỉ số tuân thủ)

Nguồn: lần chạy audit 2026-12-07 (Claude 39, Antigravity 21, Kiro 60 session). Mọi số liệu về nguyên nhân do subagent haiku thu thập; điểm đã tự kiểm: adapter Claude không đọc `subagents/`, bản lặp `tool_use` chỉ ở record `api-request*` (record `assistant` có id duy nhất, nên kết luận "lặp 1,84 lần" ở báo cáo audit đầu là sai và đã sửa), Antigravity dùng `view_file`/`replace_file_content`/`write_to_file`/`grep_search`/`invoke_subagent`. Nhiệm vụ này chỉ sửa bộ đo, không đổi skill hay CLI.

## Execution Slices

Thứ tự: viết test đỏ cho từng slice bằng fixture trong `test/support/audit-fixtures.ts`, rồi sửa adapter hoặc chỉ số cho xanh. Mỗi slice dùng `harnix repo-map --outline <path> --symbol <name> --body` trước khi đọc cả file.

- [x] [chk-audit-adapters] Slice 1 (ac-1): test chốt hành vi của `scripts/audit/adapters/claude.mjs`: fixture có cùng `tool_use` trong record `assistant` và các record `api-request`, `api-request-blob`, `api-request-shape`, khẳng định read, edit, search, subagent và command mỗi loại đúng một sự kiện. Adapter đã lọc `entry.type === "assistant"` nên test xanh ngay (ngoại lệ RED: đặc tả hành vi đã có, không đổi mã; ghi lý do ở evidence).
- [x] [chk-audit-adapters] Slice 2 (ac-2): mở rộng glob của `claude.mjs` (`expand` ở `common.mjs`) sang `projects/<dir>/<session>/subagents/agent-*.jsonl`, đặt `child: true` cho sự kiện của session con, và gộp session con vào session cha để không tăng `sampleSize`. RED: fixture hai cấp thư mục, khẳng định `mainBulkReads` chỉ đếm session chính và `childRepoMapShare` đếm session con.
- [x] [chk-audit-adapters] Slice 3 (ac-3): `scripts/audit/adapters/kiro.mjs` nhận `read_files` (đọc, `args.path` kèm `offset`/`limit`), `grep_search` và `file_search` (sự kiện search), `sub_agent_start` (payload riêng: subagent, `prompt` có repo-map hay không, `subAgentName` là reviewer hay không), `disclose_context` với `args.name` bắt đầu `harnix-` (nạp skill như lệnh `harnix skill <tên>`). `list_directory`, `code` và `orchestrate_subagent` không tạo sự kiện (tránh đếm đôi subagent). RED theo từng công cụ.
- [x] [chk-audit-adapters] Slice 4 (ac-4): `scripts/audit/adapters/antigravity.mjs` nhận `view_file` (đọc, `AbsolutePath` kèm `StartLine`/`EndLine`), `grep_search` (search), `replace_file_content`, `multi_replace_file_content`, `write_to_file` (sửa, `TargetFile`), `invoke_subagent` (`Prompt` có repo-map hay không, `Role`/`TypeName` là reviewer hay không), `skill_harnix-*` (nạp skill); giữ ghép kết quả theo thứ tự (các lệnh không xử lý vẫn phải giữ đúng thứ tự). RED: fixture trộn công cụ lạ và `run_command`.
- [x] [chk-audit-adapters] Slice 5 (ac-5): `scripts/audit/metrics/delegation.mjs` nhận các biến thể lệnh (có `--raw`, đổi thứ tự cờ, skill plan/implement/verify); tái hiện trước trên transcript thật xem vì sao Claude cho 0 trong khi một subagent thấy 6 lần nạp, rồi viết test theo nguyên nhân thật.
- [x] [chk-audit-adapters] Slice 6 (ac-6): `scripts/audit/metrics/navigation.mjs` khóa theo (path, offset, limit) cho Claude/Kiro và (path, StartLine, EndLine) cho Antigravity; sự kiện `read` thêm trường dải dòng tùy chọn trong `common.mjs`.
- [x] [chk-audit-adapters] Slice 7 (ac-7): `isProductFile` trong `compliance.mjs` loại file `.md` và thư mục `docs/`; `skills.mjs` tính đọc `SKILL.md` của skill `harnix-*` (đường dẫn kết thúc `skills/harnix-<tên>/SKILL.md`) như một lần nạp, cùng `disclose_context` của Kiro.
- [x] [chk-audit-adapters] Slice 7b (ac-10): `reviewBeforeFinish` tính subagent có loại reviewer (Claude `subagent_type` chứa `review` hoặc `test-analyzer`, Kiro `sub_agent_start` có `subAgentName` `code-reviewer` hoặc `semantic_reviewer`, Antigravity `invoke_subagent` có `Role` hoặc `TypeName` chứa `review`) xảy ra trước `--finish`. Adapter chuyển tên loại subagent thành boolean `isReviewer`, không giữ chuỗi thô (quyền riêng tư).
- [x] [chk-audit-adapters] Slice 8 (ac-9): `scripts/audit/metrics/cli.mjs` thêm quy tắc cho `--init requires`, `--prd-file and --plan-file require`, `conflicts with epic`, `combines only with` và `repo-map requires at most one`; RED bằng bảng thông điệp mẫu, khẳng định không còn rơi vào `other`.
- [x] [chk-audit-adapters] Slice 9a (ac-8): `catalog.mjs` cập nhật nếu thêm hành vi; `privacy.test.ts` và `catalog-drift.test.ts` xanh sau các slice trên.
- [x] [chk-audit-gates] Slice 9b (ac-11): `docs/AGENT_USAGE_AUDIT.md` ghi định nghĩa mới, bảng giới hạn đo còn lại (Codex không đọc được `sessions/`, Cursor không hỗ trợ), và cảnh báo số mới không so trực tiếp với số cũ vì khử trùng và công cụ mới; chạy lại audit thật rồi ghi số mới và `--since` vào tài liệu bằng số đếm, không đường dẫn.
- [x] [chk-audit-gates] Slice 10 (ac-11): bump patch lên 2.41.8 bằng `pnpm version:sync` và cập nhật `CHANGELOG.md`; chạy `pnpm selfhost:sync` chỉ khi template workflow đổi (không đổi ở task này).
- [x] [check-suite] Chạy toàn bộ suite, `pnpm lint`, `pnpm typecheck` và `pnpm format` trước khi verifying.

## Guardrails & Invariants
- Audit giữ nguyên: chỉ đọc, không mạng, không tiến trình, không API ghi (`privacy.test.ts` chặn mọi chuỗi con như `spawn`, kể cả trong comment; tránh các từ đó khi viết chú thích).
- Đầu ra chỉ có số đếm: không đường dẫn, không prompt, không tên ngoài danh mục. Loại subagent chỉ được lộ ra dưới dạng boolean.
- Không đổi tên chỉ số hiện có trong JSON (`schemaVersion: 1`); chỉ đổi cách đếm. Chỉ số mới thêm là trường mới.
- Không sửa `src/`, skill hay CLI trong task này. File `scripts/audit/metrics/cli.mjs` thuộc task này, không thuộc task `cli-error-hints`.
- Tên công cụ native của Antigravity và Kiro lấy từ transcript thật trên máy này; một tên chưa quan sát được không thêm.
- Có bump version theo yêu cầu của người dùng (decision `version-bump-authorized`, thay `no-version-bump`): `pnpm version:sync 2.41.8 --summary <text> --kind changed` một lần trước verifying, kèm `CHANGELOG.md`.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 đến ac-11 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7, ac-8, ac-9, ac-10 | chk-audit-adapters | `pnpm exec vitest run test/workflow/audit` | focused |
| ac-8, ac-11 | chk-audit-gates | `pnpm test:gates` | focused |
