# Implementation Plan: Lệnh harnix tool: kho công cụ dựng sẵn trong package

## Execution Slices

### Slice 1: Khung lệnh và registry (RED rồi GREEN)
- [ ] [chk-tool-cli] `src/core/tools/registry.ts` (dữ liệu: name, kind, summary, args, requires), `src/core/tools/run.ts` (tra tên, gợi ý tên gần nhất, nhận bộ chạy tiến trình và filesystem inject), `src/commands/tool.ts`, `src/cli-tool-command.ts`, đăng ký trong `src/cli-program.ts`. Test trước: `test/unit/core/tools/registry.test.ts`, `test/integration/commands/tool.test.ts`. Chứng minh: danh mục, tool lạ, chạy ngoài dự án.

### Slice 2: Ranh giới tiến trình và đường dẫn an toàn
- [ ] [chk-tool-safety] `src/utils/tool-process.ts` (dùng lại bộ tìm executable và xử lý shim Windows của `src/utils/check-runner.ts`; không shell; giới hạn thời gian và dung lượng output), `src/core/tools/safe-path.ts` (đường dẫn tương đối, từ chối traversal và symlink/junction thoát ra). Test trước: `test/unit/core/tools/safety.test.ts` gồm kiểm tra mã nguồn `src/core/tools` không import `node:child_process`, `node:net` hay `fetch`, và `test/unit/utils/tool-process.test.ts`.

### Slice 3: Tool `precommit`
- [ ] [chk-tool-precommit] `src/core/tools/precommit.ts`: bước dấu xung đột merge, secret (mẫu cấu trúc chuyển từ `scripts/scan-secrets.mjs`, không import `typescript`), nguồn lockfile (logic từ `scripts/scan-lockfile.mjs`, trả kết quả có cấu trúc thay vì throw); không in giá trị secret. Test trước: `test/unit/core/tools/precommit.test.ts`.

### Slice 4: Tool `guard`
- [ ] [chk-tool-guard] `src/core/tools/guard.ts`: bảng rule là dữ liệu (tên rule, mẫu, lý do), chỉ phân loại, không thực thi; đọc file thô của ag-kit trước khi viết lại. Test trước: `test/unit/core/tools/guard.test.ts` (ca allow, ca deny từng rule, lệnh có dấu nháy và pipe).

### Slice 5: Tool `with-server`
- [ ] [chk-tool-server] `src/core/tools/with-server.ts`: khởi động server qua `tool-process`, thăm dò cổng, chạy lệnh, dọn server ở mọi nhánh (kể cả lỗi và hết hạn). Đọc `with_server.py` thô và đối chiếu LICENSE trước khi viết lại. Test trước: `test/unit/core/tools/with-server.test.ts` với server giả cục bộ.

### Slice 6: Tool kiểu script (`browser`, `e2e-all`)
- [ ] [chk-tool-script] `src/tools-scripts/browser.mjs`, `src/tools-scripts/e2e-all.mjs` chuyển từ `retails/tools` (đọc thô, bỏ phần gắn cứng `lib/`, `tracer/`, đường dẫn và tên miền của dự án gốc); `src/core/tools/script-tools.ts` phân giải đường dẫn script trong package và chạy bằng `process.execPath`; kiểm tra `playwright` trước, thiếu thì trả lỗi JSON kèm hint; tsup chép script vào `dist/tools/`, cập nhật `pack:check` và `smoke:tarball`. Test trước: `test/unit/core/tools/script-tools.test.ts`.

### Slice 7: Đồng bộ bề mặt và tài liệu
- [ ] [chk-tool-gates] `scripts/audit/catalog.mjs` liệt kê lệnh `tool`; sửa `AGENTS.md` (nới có hạn chế ranh giới tiến trình, ghi `tool-process.ts` là nơi duy nhất cho `harnix tool`), `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `docs/IMPLEMENTATION_PLAN.md`, `README.md`, `NOTICE`, mẫu hướng dẫn agent (`src/templates/harnix/*`) và skill liên quan (một dòng trỏ tới `harnix tool`); kiểm tra ngân sách token; chạy `pnpm selfhost:sync` nếu workflow đổi; bump phiên bản một lần bằng `pnpm version:sync`.

### Slice 8: Exercise và cổng toàn bộ
- [ ] [chk-exercise-tool] `scripts/exercise-tool.mjs` (theo mẫu `scripts/exercise-skill-routing.mjs`) chạy `dist/cli.js tool` thật: danh mục, `precommit` trên repo mẫu tạm, `guard` allow và deny, `with-server` với server giả, `browser` khi thiếu playwright, tool lạ; summary evidence mở đầu bằng `mode: full|partial|code-only`.
- [ ] [chk-lint] `pnpm lint` (format:check rồi ESLint) xanh.
- [ ] [chk-typecheck] `pnpm typecheck` xanh.
- [ ] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm test`).

## Patterns to Mirror
- `src/cli-archive-command.ts` và `src/cli-tasks-command.ts`: đăng ký lệnh một dòng JSON, tách phần `commands` khỏi `core`.
- `src/core/platform/registry.ts`: hành vi là dữ liệu, thêm tool là thêm một bản ghi.
- `src/utils/check-runner.ts`: tìm executable, shim Windows, không shell, giới hạn thời gian.
- Tiền lệ `dist/grammars/*.wasm`: tài nguyên kèm package do tsup chép, `pack:check` và `smoke:tarball` kiểm.
- `retails/tools/browser.mjs`, `retails/tools/e2e-all.mjs`, `his/tools/dev/his-precommit.sh`, `scripts/scan-secrets.mjs`, `scripts/scan-lockfile.mjs`: logic nguồn cần chuyển và tham số hóa.
- `test/support/builders.ts`: dựng dữ liệu test; mỗi file test không quá 400 dòng và mỗi module nguồn có spec.

## NOT Building
- Thư mục `~/.harnix` hoặc cơ chế cài đặt global mới; plugin theo nền tảng; MCP; tự cài playwright.
- `docmd`, xlsx recalc, chuyển pdf/docx, `diff-pack`, `env-check`, `line-endings`, `json-get`, `bundle-size` (để sau v1).
- Gắn `guard` vào hook; telemetry; tool dùng mạng ngầm hoặc ghi ngoài thư mục làm việc.

## Guardrails & Invariants
- Mọi lệnh công khai in một dòng JSON; lỗi có `hint`; không thêm cờ `--json`.
- Không đổi schema TaskRecord, hợp đồng hook hay lệnh hiện có; `test/workflow/behavior-snapshot.golden.json` không tái sinh để qua test.
- Các danh sách miễn trừ trong `eslint.config.mjs` và test kiến trúc chỉ được co lại; không hạ ngưỡng coverage hay trần token.
- Không để lộ giá trị secret hay đường dẫn tuyệt đối trong kết quả và lỗi.
- Không sửa file đang có thay đổi chưa commit của phiên khác mà không đọc và giữ lại phần đó.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-tool-cli | `pnpm exec vitest run test/integration/commands/tool.test.ts test/unit/core/tools/registry.test.ts` | focused |
| ac-2 | chk-tool-precommit | `pnpm exec vitest run test/unit/core/tools/precommit.test.ts` | focused |
| ac-3 | chk-tool-guard | `pnpm exec vitest run test/unit/core/tools/guard.test.ts` | focused |
| ac-4 | chk-tool-server | `pnpm exec vitest run test/unit/core/tools/with-server.test.ts test/unit/utils/tool-process.test.ts` | focused |
| ac-7 | chk-tool-script | `pnpm exec vitest run test/unit/core/tools/script-tools.test.ts` | focused |
| ac-5 | chk-tool-safety | `pnpm exec vitest run test/unit/core/tools/safety.test.ts` | focused |
| ac-6 | chk-tool-gates | `pnpm test:gates` | focused |
| ac-1 ac-2 ac-3 ac-4 ac-7 | chk-exercise-tool | `node scripts/exercise-tool.mjs` | focused |
| ac-5 | chk-lint | `pnpm lint` | full |
| ac-5 | chk-typecheck | `pnpm typecheck` | full |
| ac-1 | check-suite | `pnpm test` | full |
