# Implementation Plan: Khung lệnh tool, registry và ranh giới tiến trình

## Execution Slices

### Slice 1: Registry và lệnh `harnix tool` (RED rồi GREEN)
- [x] [chk-tool-cli] (ac-1) `src/core/tools/registry.ts` (dữ liệu: name, kind, summary, requires, args), `src/core/tools/run.ts` (tra tên, gợi ý tên gần nhất, nhận filesystem và bộ chạy tiến trình inject), `src/commands/tool.ts`, `src/cli-tool-command.ts`, đăng ký trong `src/cli-program.ts`; một tool mẫu `echo-args` chỉ dùng trong test. Test trước: `test/unit/core/tools/registry.test.ts`, `test/integration/commands/tool.test.ts` (danh mục, tool lạ kèm hint, `--help`, chạy ngoài dự án).

### Slice 2: Ranh giới tiến trình và đường dẫn an toàn
- [x] [chk-tool-safety] (ac-2) `src/utils/tool-process.ts` (tái dùng bộ tìm executable và shim Windows của `check-runner`, không shell, giới hạn thời gian và dung lượng), `src/core/tools/safe-path.ts`. Test trước: `test/unit/core/tools/safety.test.ts` (gồm kiểm tra mã nguồn `src/core/tools` không import `node:child_process`, `node:net`, `fetch`) và `test/unit/utils/tool-process.test.ts`.

### Slice 3: Bộ chạy tool kiểu script
- [x] [chk-tool-script-runner] (ac-3) `src/core/tools/script-runner.ts` (phân giải `dist/tools/<tên>.mjs` quanh `import.meta.url`, kiểm `requires` bằng phân giải module, chạy qua `tool-process` bằng `process.execPath`), `src/tools-scripts/` (một script mẫu cho test), cập nhật `tsup.config.ts`, `pack:check`, `smoke:tarball`. Test trước: `test/unit/core/tools/script-runner.test.ts` (thiếu phụ thuộc trả lỗi kèm hint, script có mặt, mã thoát).

### Slice 4: Đồng bộ bề mặt và tài liệu
- [x] [chk-tool-gates] (ac-4) `scripts/audit/catalog.mjs` liệt kê lệnh `tool`; sửa `AGENTS.md` (nới có hạn chế, `tool-process.ts` là nơi duy nhất cho `harnix tool`), `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `docs/IMPLEMENTATION_PLAN.md`, `README.md`, `NOTICE`, mẫu hướng dẫn agent (`src/templates/harnix/*`) và skill liên quan (một dòng trỏ tới `harnix tool`); kiểm ngân sách token; `pnpm selfhost:sync` nếu workflow đổi; bump `X.Y.0-dev.N` một lần bằng `pnpm version:sync`.

### Slice 5: Exercise và cổng toàn bộ
- [x] [chk-exercise-tool] (ac-1, ac-3) `scripts/exercise-tool.mjs core` (theo mẫu `scripts/exercise-skill-routing.mjs`; các nhóm `readonly`, `process`, `data` do member sau thêm) chạy `dist/cli.js tool` thật: danh mục, tool lạ, script thiếu phụ thuộc; summary evidence mở đầu bằng `mode: full|partial|code-only`.
- [x] [chk-lint] (ac-2) `pnpm lint` xanh.
- [x] [chk-typecheck] (ac-2) `pnpm typecheck` xanh.
- [x] [check-suite] (ac-1) Toàn bộ test của dự án xanh (`pnpm test`).

## Patterns to Mirror
- `src/cli-archive-command.ts`, `src/cli-tasks-command.ts`: đăng ký lệnh, in một dòng JSON.
- `src/core/platform/registry.ts`: hành vi là dữ liệu, thêm tool là thêm một bản ghi.
- `src/utils/check-runner.ts`: tìm executable, shim Windows, không shell, giới hạn thời gian.
- Tiền lệ `dist/grammars/*.wasm`: tài nguyên kèm package do tsup chép, `pack:check` và `smoke:tarball` kiểm.
- `test/support/builders.ts`: dựng dữ liệu test; mỗi file test không quá 400 dòng và mỗi module nguồn có spec.

## NOT Building
- Tool thực tế (member 2, 3, 4); `~/.harnix`; plugin theo nền tảng; MCP; tự cài phụ thuộc; telemetry.

## Guardrails & Invariants
- Mọi lệnh công khai in một dòng JSON; lỗi có `hint`; không thêm cờ `--json`.
- Không đổi schema TaskRecord, hợp đồng hook hay lệnh hiện có; golden snapshot không tái sinh để qua test.
- Miễn trừ trong `eslint.config.mjs` và test kiến trúc chỉ co lại; không hạ coverage hay trần token.
- Không để lộ secret hay đường dẫn tuyệt đối; không ghi đè thay đổi chưa commit của phiên khác.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-tool-cli | `pnpm exec vitest run test/integration/commands/tool.test.ts test/unit/core/tools/registry.test.ts` | focused |
| ac-2 | chk-tool-safety | `pnpm exec vitest run test/unit/core/tools/safety.test.ts test/unit/utils/tool-process.test.ts` | focused |
| ac-3 | chk-tool-script-runner | `pnpm exec vitest run test/unit/core/tools/script-runner.test.ts` | focused |
| ac-4 | chk-tool-gates | `pnpm test:gates` | focused |
| ac-1 ac-3 | chk-exercise-tool | `node scripts/exercise-tool.mjs core` | focused |
| ac-2 | chk-lint | `pnpm lint` | full |
| ac-2 | chk-typecheck | `pnpm typecheck` | full |
| ac-1 | check-suite | `pnpm test` | full |
