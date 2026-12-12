# Lệnh harnix tool: kho công cụ dựng sẵn trong package

- **ID:** 20261211-215539-harnix-tool-command
- **Mode:** full
- **Status:** cancelled/cancelling
- **Created:** 2026-12-11 21:55:39 +07:00
- **Updated:** 2026-12-11 22:49:21 +07:00

**Verdict:** CANCELLED — Thay bằng Epic harnix-tool-suite: danh sách tool mở rộng lên 13 và chia thành 4 member; tài liệu research và quyết định được chuyển sang Epic.

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/7 met or waived |
| Required checks | 0% | 0/11 passed |
| Residual risks | 3 | r1-unproven-demand: medium, r2-shared-worktree: medium, r3-boundary-relaxation: medium |

## Goal

Thêm lệnh công khai harnix tool để agent liệt kê và chạy các công cụ dựng sẵn đóng gói trong package, không thêm thư mục global.

## Relevant paths

- `AGENTS.md`
- `NOTICE`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-tool.mjs`
- `src/cli-program.ts`
- `src/cli-tool-command.ts`
- `src/commands/tool.ts`
- `src/core/tools/**`
- `src/tools-scripts/**`
- `src/utils/tool-process.ts`
- `test/integration/commands/tool.test.ts`
- `test/unit/core/tools/**`
- `test/unit/utils/tool-process.test.ts`
- `tsup.config.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): harnix tool không tham số in đúng một dòng JSON liệt kê danh mục (name, kind builtin|script, summary, requires); tên tool lạ trả lỗi JSON kèm hint tên gần nhất; chạy được ở thư mục chưa init Harnix.
- [ ] `ac-2` (pending): harnix tool precommit [path...] chạy các bước chỉ đọc (dấu xung đột merge, secret theo mẫu có tiền tố nhà cung cấp, nguồn lockfile ngoài registry) và in JSON từng bước pass/fail kèm file:line; không bao giờ in giá trị secret; mã khác 0 khi có bước fail.
- [ ] `ac-3` (pending): harnix tool guard --command "<lệnh>" in JSON allow hoặc deny kèm tên rule cho lệnh phá hoại (xóa đệ quy gốc hoặc home, git push --force, git reset --hard, DROP/TRUNCATE...), không bao giờ thực thi lệnh; mã khác 0 khi deny.
- [ ] `ac-4` (pending): harnix tool with-server --server "<lệnh>" --port <n> [--timeout <giây>] -- <lệnh> khởi động server, chờ cổng mở, chạy lệnh, luôn dừng server kể cả khi lệnh hoặc chờ thất bại; mã thoát là của lệnh; hết hạn chờ trả lỗi JSON rõ ràng.
- [ ] `ac-5` (pending): Ranh giới tiến trình: chỉ module src/utils/tool-process.ts bật tiến trình con, bằng executable cộng mảng đối số, không shell; tool kiểu script chỉ chạy script có sẵn trong package bằng process.execPath; tool nhận đường dẫn chỉ đọc trong thư mục làm việc (từ chối traversal, symlink hoặc junction thoát ra); không tool nào tự dùng mạng, cài đặt hay ghi ngoài thư mục làm việc.
- [ ] `ac-6` (pending): Bề mặt công khai đồng bộ: catalog audit, PRD, workflow, README, AGENTS.md, mẫu hướng dẫn agent; pnpm test:gates xanh.
- [ ] `ac-7` (pending): harnix tool browser và harnix tool e2e-all chạy script .mjs có sẵn trong package (đã bỏ phần gắn cứng của dự án gốc); thiếu playwright thì trả lỗi JSON kèm hint cài đặt do người dùng tự chạy, không cài giúp và không bị crash.

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-tool-cli` (focused): Lệnh tool: danh mục, tool lạ, chạy ngoài dự án — chưa chạy / not yet run
- [ ] `chk-tool-safety` (focused): Ranh giới tiến trình, đường dẫn, mạng — chưa chạy / not yet run
- [ ] `chk-tool-gates` (focused): Test hợp đồng: catalog audit, kiến trúc, docs, ngân sách token — chưa chạy / not yet run
- [ ] `chk-exercise-tool` (focused): Exercise: chạy dist/cli.js tool thật, các tool và ca lỗi — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và format — chưa chạy / not yet run
- [ ] `chk-typecheck` (full): Typecheck — chưa chạy / not yet run
- [ ] `chk-tool-precommit` (focused): Tool precommit — chưa chạy / not yet run
- [ ] `chk-tool-guard` (focused): Tool guard — chưa chạy / not yet run
- [ ] `chk-tool-server` (focused): Tool with-server — chưa chạy / not yet run
- [ ] `chk-tool-script` (focused): Tool kiểu script: browser, e2e-all, thiếu playwright — chưa chạy / not yet run

## Decisions

- **d1-no-global-dir** — Không tạo thư mục global (~/.harnix); tool đóng gói trong package và gọi bằng harnix tool.
  - _Why:_ AGENTS.md cấm ~/.harnix và runtime ngoài package; package đã cài global nên tool đi cùng phiên bản và hash.
- **d2-v1-five-tools** — v1 gồm precommit, guard, browser, with-server, e2e-all; secrets, lockfile, bundle-size không còn là tool riêng (secrets và lockfile gộp vào precommit, bundle-size bỏ).
  - _Why:_ Nguồn là kho tool thật của người dùng (retails/tools, his/tools/dev) và nhóm tool lặp lại ở nhiều bộ plugin (guard, trình duyệt, chạy server cho e2e); bằng chứng từ research/tool-shortlist.md.
- **d3-process-boundary-relaxed** — Nới có hạn chế (người dùng quyết định 2026-12-11): harnix tool được bật tiến trình con chỉ qua src/utils/tool-process.ts, executable cộng mảng đối số, không shell; tool kiểu script chỉ chạy script có sẵn trong package bằng process.execPath; with-server chạy lệnh do người dùng truyền rõ ràng; không mạng ngầm, không tự cài phụ thuộc.
  - _Why:_ browser, with-server và e2e-all không thể làm thuần TypeScript trong tiến trình hiện tại; AGENTS.md phải sửa cùng PRD và workflow trong cùng thay đổi.
- **d4-license-and-provenance** — with-server và guard dựa trên mẫu Apache-2.0 (anthropics/skills webapp-testing) và MIT (ag-kit): viết lại bằng TypeScript sau khi đọc file thô, giữ thông báo trong NOTICE; script của người dùng dùng tự do; không copy mã chưa xác nhận giấy phép.
  - _Why:_ Báo cáo web chỉ xác nhận giấy phép của vài skill, một phần qua bản tóm tắt; phải đối chiếu LICENSE thô trước khi chép.
- **d5-deferred** — Để sau v1: docmd (Python, thư viện nặng, OCR tiếng Việt), xlsx recalc (LibreOffice), chuyển pdf/docx, diff-pack, env-check, line-endings, json-get, bundle-size.
  - _Why:_ Cần runtime hoặc phụ thuộc ngoài Node; chưa có dữ liệu agent lặp lại; thêm khi audit --repeats cho thấy lặp từ 3 task.

## Residual risks

- **r1-unproven-demand** (medium) — Chưa có dữ liệu transcript cho thấy agent viết lại secrets/lockfile/bundle-size; audit --repeats chỉ cho khuôn lệnh chung (python/node 14 session). (Mitigation: v1 nhỏ; chạy lại audit --repeats sau vài tuần để quyết định mở rộng hay gỡ.)
- **r2-shared-worktree** (medium) — Một phiên Claude khác đang làm task audit-wilson-routing-scope trên cùng cây làm việc; AGENTS.md, README.md và docs/HARNIX_PRD.md đã đổi chưa commit, trùng file task này sẽ sửa. (Mitigation: Chỉ triển khai khi phiên kia xong hoặc dùng worktree riêng; kiểm tra git status trước khi sửa; không ghi đè thay đổi của người khác.)
- **r3-boundary-relaxation** (medium) — Nới ranh giới tiến trình mở thêm bề mặt thực thi (with-server chạy lệnh do người dùng truyền, tool script chạy Node với Playwright ngoài). (Mitigation: Một module duy nhất bật tiến trình, test chặn import child_process ở nơi khác trong src/core/tools, danh sách tool là dữ liệu, with-server không chạy shell và luôn dọn server.)

## Cancellation

- **Reason:** Thay bằng Epic harnix-tool-suite: danh sách tool mở rộng lên 13 và chia thành 4 member; tài liệu research và quyết định được chuyển sang Epic.

## Evidence

_None recorded yet._
