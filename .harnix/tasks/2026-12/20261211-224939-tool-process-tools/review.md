# Nhóm tool chạy tiến trình

- **ID:** 20261211-224939-tool-process-tools
- **Mode:** full
- **Epic:** 20261211-224936-harnix-tool-suite
- **Status:** completed/finishing
- **Created:** 2026-12-11 22:49:39 +07:00
- **Updated:** 2026-12-12 09:22:32 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 10/10 passed |
| Residual risks | 4 | r1-arbitrary-command: medium, r2-orphan-server: medium, r3-exercise-partial: medium, r4-port-who-linux-unverified: low |

## Goal

Thêm năm tool bật tiến trình trong ranh giới đã nới: run-summary, with-server, port-who và hai script browser, e2e-all chuyển từ kho tool của người dùng.

## Relevant paths

- `README.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-tool.mjs`
- `src/commands/tool.ts`
- `src/core/tools/**`
- `src/templates/harnix/**`
- `src/tools-scripts/**`
- `src/utils/check-runner.ts`
- `src/utils/tool-process.ts`
- `test/unit/core/tools/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +18 / -0 |
| `README.md` | modified | +30 / -29 |
| `docs/HARNIX_PRD.md` | modified | +3 / -0 |
| `eslint.config.mjs` | modified | +8 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-tool.mjs` | added | - |
| `scripts/pack-check.mjs` | modified | +5 / -0 |
| `scripts/smoke-tarball.mjs` | modified | +16 / -1 |
| `src/cli-program.ts` | modified | +2 / -0 |
| `src/cli-tool-command.ts` | added | - |
| `src/commands/tool.ts` | added | - |
| `src/core/tools/args.ts` | added | - |
| `src/core/tools/browser.ts` | added | - |
| `src/core/tools/command-line.ts` | added | - |
| `src/core/tools/e2e-all.ts` | added | - |
| `src/core/tools/env-check.ts` | added | - |
| `src/core/tools/guard-rules.ts` | added | - |
| `src/core/tools/guard.ts` | added | - |
| `src/core/tools/lockfile-sources.ts` | added | - |
| `src/core/tools/port-who.ts` | added | - |
| `src/core/tools/precommit-rules.ts` | added | - |
| `src/core/tools/precommit.ts` | added | - |
| `src/core/tools/redact.ts` | added | - |
| `src/core/tools/registry.ts` | added | - |
| `src/core/tools/run-summary.ts` | added | - |
| `src/core/tools/run.ts` | added | - |
| `src/core/tools/safety.ts` | added | - |
| `src/core/tools/script-runner.ts` | added | - |
| `src/core/tools/text-check.ts` | added | - |
| `src/core/tools/text-files.ts` | added | - |
| `src/core/tools/types.ts` | added | - |
| `src/core/tools/with-server.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/tools-scripts/.gitkeep` | added | - |
| `src/tools-scripts/browser.mjs` | added | - |

_(32 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): harnix tool run-summary [--max-lines <n>] -- <exe> [args] chạy lệnh bằng executable cộng mảng đối số (không shell) và in JSON: exitCode, durationMs, tối đa n dòng lỗi hoặc thất bại, đuôi output; log đầy đủ đã che secret ghi vào .harnix/tmp/tool-logs khi dự án đã init (logPath), không ghi khi chưa init; mã thoát của tool phản ánh mã của lệnh.
- [x] `ac-2` (met): harnix tool with-server --server "<lệnh>" --port <n> [--timeout <giây>] -- <lệnh> khởi động server, chờ cổng mở, chạy lệnh, luôn dừng server kể cả khi lệnh hoặc việc chờ thất bại; mã thoát là của lệnh; hết hạn chờ trả lỗi JSON rõ ràng.
- [x] `ac-3` (met): harnix tool port-who <cổng> in JSON tiến trình đang giữ cổng (pid, tên, lệnh nếu đọc được) trên Windows và Linux, chỉ đọc, không bao giờ kết thúc tiến trình; cổng trống trả kết quả rỗng rõ ràng.
- [x] `ac-4` (met): harnix tool browser (login, text, shot, eval) chạy script .mjs đóng gói, bỏ phần gắn cứng của dự án gốc; chỉ nhận URL http(s); che dữ liệu nhạy cảm trong output; thiếu playwright thì lỗi JSON kèm hint, không crash; profile đăng nhập chỉ nằm trong thư mục làm việc.
- [x] `ac-5` (met): harnix tool e2e-all [--only a,b] chạy mọi script e2e trong một thư mục qua browser, tóm tắt pass/fail bằng JSON, thư mục và tên helper là tham số thay vì gắn cứng.
- [x] `ac-6` (met): Bề mặt đồng bộ cho năm tool: catalog audit, README, mẫu hướng dẫn agent, ngân sách token; pnpm test:gates xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-12 09:20:34 +07:00)
- [x] `chk-tool-run-summary` (focused): Tool run-summary — pass (2026-12-12 09:17:43 +07:00)
- [x] `chk-tool-with-server` (focused): Tool with-server — pass (2026-12-12 09:17:48 +07:00)
- [x] `chk-tool-port-who` (focused): Tool port-who — pass (2026-12-12 09:17:51 +07:00)
- [x] `chk-tool-browser` (focused): Tool browser (script) — pass (2026-12-12 09:17:54 +07:00)
- [x] `chk-tool-e2e-all` (focused): Tool e2e-all (script) — pass (2026-12-12 09:17:58 +07:00)
- [x] `chk-tool-gates` (focused): Test hợp đồng: catalog audit, docs, ngân sách token — pass (2026-12-12 09:18:11 +07:00)
- [x] `chk-exercise-tool` (focused): Exercise: chạy dist/cli.js tool thật cho năm tool (server giả, cổng thật, playwright thiếu) — pass (2026-12-12 09:21:34 +07:00)
- [x] `chk-lint` (full): Lint và format — pass (2026-12-12 09:22:08 +07:00)
- [x] `chk-typecheck` (full): Typecheck — pass (2026-12-12 09:22:16 +07:00)

## Decisions

- **d1-browser-subset** — browser v1 chỉ có login, text, shot, eval; lệnh run (chạy script tùy ý của người dùng trong trang) để sau.
  - _Why:_ run thực thi mã tùy ý trong trình duyệt đã đăng nhập; chưa có nhu cầu đủ chắc để mở bề mặt này.
- **d2-run-summary-log** — run-summary chỉ ghi log vào .harnix/tmp/tool-logs khi dự án đã init (thư mục git-ignored); chưa init thì không ghi và trả phần tóm tắt.
  - _Why:_ Tool không được ghi ngoài thư mục làm việc và không tạo trạng thái ngoài ý muốn.
- **trace-door** — Cổng một chiều: lệnh công khai harnix tool và danh mục tool thành hợp đồng sau phát hành; Full, đã chạy pass 2 và 3.
  - _Why:_ Mỗi tool nằm sau một registry nên gỡ hoặc ẩn từng tool được trước khi phát hành bản minor; hợp đồng chung ở spec.md của Epic.

## Residual risks

- **r1-arbitrary-command** (medium) — run-summary và with-server chạy lệnh do người dùng hoặc agent truyền vào. (Mitigation: Không shell, giới hạn thời gian và dung lượng output, che secret trong log; khuyến nghị dùng guard trước; ghi rõ trong tài liệu tool.)
- **r2-orphan-server** (medium) — with-server để lại tiến trình server mồ côi trên Windows. Tripwire: sau test, cổng fixture vẫn mở. Mitigation: dừng cả cây tiến trình trong finally, test kiểm cổng đóng. Stop condition: không dừng được cây tiến trình ổn định thì cắt with-server khỏi phạm vi và replan.
- **r3-exercise-partial** (medium) — browser và e2e-all chỉ được chạy thật tới câu trả lời thiếu Playwright; chưa có trình duyệt thật nào được điều khiển trong phiên này. Tripwire: người dùng chạy browser login và gặp lỗi launch. Mitigation: hàm thuần (URL, cookie, che dữ liệu, tham số) có test; launch giữ đúng logic của script gốc. Stop condition: không phát hành bản minor mà chưa có một lần chạy browser text thật do người dùng xác nhận.
- **r4-port-who-linux-unverified** (low) — port-who chỉ kiểm bằng đầu ra mẫu của ss và lsof, chưa chạy trên Linux hay macOS thật. Tripwire: ss đổi định dạng cột. Mitigation: parser chỉ đọc cột địa chỉ cục bộ và chuỗi users:; lsof là đường dự phòng. Stop condition: trả supported:false thay vì đoán.

## Evidence

- `chk-tool-run-summary` — pass (2026-12-12 09:17:43 +07:00): pnpm exec vitest run test/unit/core/tools/run-summary.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-with-server` — pass (2026-12-12 09:17:48 +07:00): pnpm exec vitest run test/unit/core/tools/with-server.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-port-who` — pass (2026-12-12 09:17:51 +07:00): pnpm exec vitest run test/unit/core/tools/port-who.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-browser` — pass (2026-12-12 09:17:54 +07:00): pnpm exec vitest run test/unit/core/tools/browser.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-e2e-all` — pass (2026-12-12 09:17:58 +07:00): pnpm exec vitest run test/unit/core/tools/e2e-all.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-gates` — pass (2026-12-12 09:18:11 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-tool` — pass (2026-12-12 09:21:34 +07:00): node scripts/exercise-tool.mjs process — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-12 09:20:34 +07:00): pnpm test — exit 0
- `chk-lint` — pass (2026-12-12 09:22:08 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-typecheck` — pass (2026-12-12 09:22:16 +07:00): pnpm typecheck — exit 0
