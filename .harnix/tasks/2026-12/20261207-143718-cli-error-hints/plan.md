# Implementation Plan: Bổ sung hint có lệnh sửa chạy được cho các lỗi workflow hay gặp

Nguồn: audit 2026-12-07 và đọc mã. Đã tự kiểm: `parseCheckSpec(spec: string)` (`src/core/workflow/init-spec.ts:32`) gọi `spec.trim()` nên một giá trị không phải chuỗi sinh `spec.trim is not a function`; `--tick --brief` đã được chấp nhận, `--epic-order --brief` và `--set-paths` đã có hint (các lỗi ấy đến từ session cũ), nên task này KHÔNG đụng chúng. Từ subagent (chưa tự kiểm từng dòng): các thông điệp thiếu marker `Gợi ý:` nằm ở `workflow-flags.ts:134,141`, `obligations.ts:21,44,236`, `ready.ts:22`, `init-task.ts:184`, `init-artifacts.ts:21`, `init-lineage.ts:51`, `init-issues.ts:35`, `suite-gate.ts:137,203,225,232`, `cli-helpers.ts:273`, `workflow-helpers.ts:94`.

## Execution Slices

Cơ chế: một bảng duy nhất `{ khớp thông điệp -> hint }` trong `src/commands/workflow-error-hints.ts`, gộp `fixedHint` (`workflow-command.ts:28`) và `reasonHint`; `enhanceErrorMessage` (`workflow-command.ts:38`) nối `\nGợi ý: ...`; `src/cli-hints.ts` `splitHint` tách thành trường `hint`. Lõi `src/core/workflow` KHÔNG chứa chuỗi hint tiếng Việt; thông điệp gốc giữ nguyên để không đổi hợp đồng và golden. Thông điệp đã có `Gợi ý:` thì không nối thêm lần nữa.

- [x] [chk-hints-focused] Slice 1 (ac-4): RED rồi GREEN cho bảng hint: một test đơn vị khẳng định mỗi mục bảng có `Gợi ý: ` và một lệnh bắt đầu bằng `harnix`; chuyển `fixedHint`, `reasonHint` vào bảng, giữ nguyên đầu ra của test hiện có (`workflow-error-hints.test.ts` ở unit và integration, `cli-contract.test.ts:232-298`).
- [x] [chk-hints-focused] Slice 2 (ac-1): hint cho lỗi cờ và khởi tạo: `--criterion` thiếu `--met` (`harnix workflow --criterion <ids> --met`), `--evidence` chỉ đi với `--criterion` (ví dụ đầy đủ `--evidence --check <id> --result passed --summary <t> --exit-code 0 --criterion <ids> --met`), `--init` thiếu tiêu đề, tiêu đề có dấu thiếu `--slug`, `--prd-file/--plan-file` cần `--mode full`, `--epic` xung đột follow-up (nêu bỏ `--epic` hoặc bỏ `--follow-up`), `--cancel` thiếu JSON (`--cancel --reason <why>`), `repo-map` nhận tối đa một cờ truy vấn (liệt kê `--query|--impact|--tests|--outline|--refs|--events`).
- [x] [chk-hints-focused] Slice 3 (ac-2): hint cho lỗi hợp đồng: `contractRevision` chỉ khi obligation đổi lúc replan (nêu `--transition planning...` hay save một lần với checkpoint `replan` và `contractRevision.reason`), persist replan trước `contractRevision`, thiếu tiêu chí nghiệm thu (`--add-criterion <id> --text <t> --check <id>`), giữ nguyên check đã fail (`--replace-check <old> <new> --reason <why>`; thông điệp đã nhúng sẵn, chuyển thành trường `hint` và không lặp), suite thiếu input source+test hoặc sai lệnh test (nêu ví dụ `--input "src/**+test/**"` và lệnh từ `harnix verify-plan`). Truy vết trước cách `ready.ts:22` (mảng `issues`) đi ra CLI để gắn hint đúng chỗ.
- [x] [chk-hints-focused] Slice 4 (ac-3): RED: `--init --title T --with-check` trả `argument missing` không có `hint` (đã quan sát qua `runCli`), và `--with-check requires "<ví dụ>"` (`init-spec.ts:34`) không có `hint`; GREEN: `commandHints` trong `src/cli-hints.ts` thêm hint cho thông điệp `option '<cờ> <giá trị>' argument missing` (nêu cờ cần giá trị ngay sau, ví dụ đầy đủ cho `--with-check`), và một luật trong bảng hint cho `--with-check requires`. `spec.trim is not a function` không tái hiện được ở 2.41.8 nên không có mã sửa cho nó (đã ghi `--add-risk`).
- [x] [chk-hints-gates] Slice 5 (ac-4): `docs/HARNIX_WORKFLOW.md` quanh dòng 166 ("Lỗi kèm gợi ý") và 194 ("Lỗi flag có lệnh sửa chạy được") nêu quy ước bảng hint; `test/workflow/cli-contract.test.ts` thêm bảng (thông điệp -> hint regex) cho mọi mục Slice 2 và 3; golden `behavior-snapshot.golden.json` KHÔNG regenerate (chỉ có một hint ở dòng 1185 và phải giữ nguyên).
- [x] [chk-hints-gates] Slice 6: bump patch một lần bằng `pnpm version:sync <version> --summary <text> --kind changed` (2.41.9, kế tiếp 2.41.8 của task `audit-instrument-accuracy`) và cập nhật `CHANGELOG.md`; không đụng `src/templates/harnix/workflow.md` (còn khoảng 77 token dưới trần 2500, và trần không được nâng) nên không cần `pnpm selfhost:sync`.
- [x] [check-suite] Chạy toàn bộ suite, `pnpm format`, `pnpm lint` và `pnpm typecheck` trước khi verifying.

## Guardrails & Invariants
- Không đổi hành vi cờ, thông điệp gốc hay exit code; chỉ thêm hint. Trường `hint` chỉ xuất hiện khi thông điệp chưa có marker.
- Mọi hint nêu một lệnh `harnix` chạy được hoặc danh sách giá trị hợp lệ; không dán đường dẫn máy hay nội dung người dùng.
- Không nâng trần token; không sửa `workflow.md`; không regenerate golden.
- File mới trong `src/commands` giữ tối đa 300 dòng mã, complexity tối đa 20; test tối đa 400 dòng, dùng builder trong `test/support/`.
- Không sửa `scripts/audit/**` (thuộc task `audit-instrument-accuracy`, kể cả bộ phân loại lỗi).
- Thay đổi chỉ trong `src/commands/**` (lớp lệnh) để lõi `src/core/workflow` không biết ngôn ngữ hint; trường hợp bắt buộc đổi lõi phải ghi decision.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3, ac-4 | chk-hints-focused | `pnpm exec vitest run test/unit/commands test/integration/commands test/unit/core/workflow test/workflow/cli-contract.test.ts test/unit/cli-hints.test.ts` | focused |
| ac-4 | chk-hints-gates | `pnpm test:gates` | focused |
