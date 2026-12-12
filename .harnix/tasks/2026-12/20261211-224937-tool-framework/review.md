# Khung lệnh tool, registry và ranh giới tiến trình

- **ID:** 20261211-224937-tool-framework
- **Mode:** full
- **Epic:** 20261211-224936-harnix-tool-suite
- **Status:** completed/finishing
- **Created:** 2026-12-11 22:49:37 +07:00
- **Updated:** 2026-12-12 08:47:36 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 6 | r1-unproven-demand: medium, r2-shared-worktree: medium, r3-boundary-relaxation: medium, r4-stale-exercise-build: medium, r5-exercise-partial: low, r6-smoke-tarball-not-run: low |

## Goal

Dựng lệnh harnix tool, registry dữ liệu, mô-đun tiến trình duy nhất, bộ chạy script đóng gói và đồng bộ ranh giới nới có hạn chế trong AGENTS.md, PRD và workflow.

## Relevant paths

- `AGENTS.md`
- `NOTICE`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-tool.mjs`
- `src/cli-program.ts`
- `src/cli-tool-command.ts`
- `src/commands/tool.ts`
- `src/core/tools/**`
- `src/templates/harnix/**`
- `src/tools-scripts/**`
- `src/utils/tool-process.ts`
- `test/integration/commands/tool.test.ts`
- `test/unit/core/tools/**`
- `test/unit/utils/tool-process.test.ts`
- `tsup.config.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +3 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-tool.mjs` | added | - |
| `scripts/pack-check.mjs` | modified | +5 / -0 |
| `scripts/smoke-tarball.mjs` | modified | +16 / -1 |
| `src/cli-program.ts` | modified | +2 / -0 |
| `src/cli-tool-command.ts` | added | - |
| `src/commands/tool.ts` | added | - |
| `src/core/tools/args.ts` | added | - |
| `src/core/tools/registry.ts` | added | - |
| `src/core/tools/run.ts` | added | - |
| `src/core/tools/safety.ts` | added | - |
| `src/core/tools/script-runner.ts` | added | - |
| `src/core/tools/types.ts` | added | - |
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
| `src/utils/tool-process.ts` | added | - |
| `test/integration/commands/tool.test.ts` | added | - |
| `test/unit/cli-tool-command.test.ts` | added | - |
| `test/unit/core/tools/args.test.ts` | added | - |
| `test/unit/core/tools/registry.test.ts` | added | - |
| `test/unit/core/tools/safety.test.ts` | added | - |
| `test/unit/core/tools/script-runner.test.ts` | added | - |
| `test/unit/core/tools/types.test.ts` | added | - |
| `test/unit/utils/tool-process.test.ts` | added | - |
| `test/workflow/cli-contract.test.ts` | modified | +2 / -1 |
| `test/workflow/tool-exercise.test.ts` | added | - |
| `tsup.config.ts` | modified | +12 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool không tham số in một dòng JSON liệt kê danh mục (name, kind builtin|script, summary, requires, args); tên tool lạ trả lỗi JSON kèm hint tên gần nhất; harnix tool <tên> --help in đối số của tool đó; chạy được ở thư mục chưa init Harnix.
- [x] `ac-2` (met): Ranh giới tiến trình và đường dẫn: chỉ src/utils/tool-process.ts bật tiến trình con (executable cộng mảng đối số, không shell, giới hạn thời gian và dung lượng output, tìm executable theo logic của check-runner); src/core/tools không import node:child_process, node:net hay fetch; đường dẫn tool nhận chỉ đọc trong thư mục làm việc, từ chối traversal, symlink và junction thoát ra.
- [x] `ac-3` (met): Tool kiểu script: script .mjs nằm trong src/tools-scripts, tsup chép vào dist/tools, chạy bằng process.execPath; phụ thuộc ngoài khai báo trong requires, thiếu thì trả lỗi JSON kèm hint cài đặt do người dùng tự chạy, không cài giúp và không crash; pack:check và smoke:tarball kiểm sự có mặt của script.
- [x] `ac-4` (met): Bề mặt công khai đồng bộ: catalog audit, PRD, workflow, IMPLEMENTATION_PLAN, README, AGENTS.md (nới có hạn chế ranh giới tiến trình), mẫu hướng dẫn agent, NOTICE; ngân sách token không tăng quá trần; pnpm test:gates xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-12 08:46:51 +07:00)
- [x] `chk-tool-cli` (focused): Lệnh tool: danh mục, tool lạ, --help, chạy ngoài dự án — pass (2026-12-12 08:40:19 +07:00)
- [x] `chk-tool-safety` (focused): Ranh giới tiến trình, đường dẫn, mạng — pass (2026-12-12 08:40:23 +07:00)
- [x] `chk-tool-script-runner` (focused): Chạy script trong package, thiếu phụ thuộc — pass (2026-12-12 08:40:27 +07:00)
- [x] `chk-tool-gates` (focused): Test hợp đồng: catalog audit, kiến trúc, docs, ngân sách token — pass (2026-12-12 08:43:07 +07:00)
- [x] `chk-exercise-tool` (focused): Exercise: chạy dist/cli.js tool thật (danh mục, tool lạ, script thiếu phụ thuộc) — pass (2026-12-12 08:47:03 +07:00)
- [x] `chk-lint` (full): Lint và format — pass (2026-12-12 08:43:43 +07:00)
- [x] `chk-typecheck` (full): Typecheck — pass (2026-12-12 08:43:53 +07:00)

## Decisions

- **d1-no-global-dir** — Không tạo thư mục global (~/.harnix); tool đóng gói trong package và gọi bằng harnix tool.
  - _Why:_ AGENTS.md cấm ~/.harnix và runtime ngoài package; package đã cài global nên tool đi cùng phiên bản và hash.
- **d2-process-boundary-relaxed** — Nới có hạn chế (người dùng quyết định 2026-12-11): tiến trình con chỉ qua src/utils/tool-process.ts, executable cộng mảng đối số, không shell; script chỉ chạy bằng process.execPath từ dist/tools; không mạng ngầm, không tự cài phụ thuộc.
  - _Why:_ browser, with-server, e2e-all, run-summary, port-who không làm thuần TypeScript trong tiến trình hiện tại; AGENTS.md, PRD và workflow phải sửa cùng thay đổi.
- **d3-license-provenance** — Mã dựa trên nguồn có giấy phép (Apache-2.0, MIT) chỉ được viết lại sau khi đọc file thô và đối chiếu LICENSE, giữ thông báo trong NOTICE; CC-BY-SA-4.0 chỉ tham khảo; không chép mã chưa xác nhận giấy phép.
  - _Why:_ Các báo cáo web chỉ xác nhận giấy phép của một phần repo và một phần qua bản tóm tắt.
- **d4-scope-by-epic** — 13 tool chia cho 4 member (khung, đọc-chỉ phân tích, tiến trình, dữ liệu và báo cáo); danh mục chi tiết nằm ở spec.md của Epic; tool để sau và bỏ ghi ở spec.md mục 4.
  - _Why:_ Người dùng chốt danh sách 2026-12-11; hợp đồng chung tránh lặp giữa các member.
- **trace-door** — Cổng một chiều: lệnh công khai harnix tool và danh mục tool thành hợp đồng sau phát hành; Full, đã chạy pass 2 và 3.
  - _Why:_ Mỗi tool nằm sau một registry nên gỡ hoặc ẩn từng tool được trước khi phát hành bản minor; hợp đồng chung ở spec.md của Epic.

## Residual risks

- **r1-unproven-demand** (medium) — Chưa có dữ liệu transcript cho thấy agent viết lại các tool này; audit --repeats chỉ cho khuôn lệnh chung (python/node 14 session). Danh sách dựa trên kho tool của người dùng và suy luận về độ hữu ích. (Mitigation: Phát hành theo từng member; chạy lại audit --repeats sau vài tuần để quyết định mở rộng hay gỡ.)
- **r2-shared-worktree** (medium) — Một phiên Claude khác làm việc trên cùng cây làm việc; AGENTS.md, README.md và docs/HARNIX_PRD.md có thay đổi chưa commit trùng file Epic này sẽ sửa. (Mitigation: Kiểm tra git status trước khi sửa; đọc và giữ phần của người khác; chỉ triển khai khi phiên kia xong hoặc dùng worktree riêng.)
- **r3-boundary-relaxation** (medium) — Nới ranh giới tiến trình mở thêm bề mặt thực thi (with-server chạy lệnh do người dùng truyền, run-summary chạy lệnh tùy ý, script Node với Playwright ngoài). (Mitigation: Một module duy nhất bật tiến trình; test chặn import child_process ở src/core/tools; danh sách tool là dữ liệu; không shell; with-server luôn dọn server.)
- **r4-stale-exercise-build** (medium) — check exercise chạy dist cũ nên xanh giả. Tripwire: dist/cli.js cũ hơn src. Mitigation: exercise-tool.mjs tự build khi dist cũ hơn nguồn, test của script kiểm điều đó. Stop condition: evidence exercise không ghi mode thì bị coi là code-only.
- **r5-exercise-partial** (low) — Exercise ac-3 chạy mode partial: registry chưa có tool kiểu script nên đường chạy script thật qua dist chỉ được test đơn vị bằng fixture. Tripwire: member 3 thêm browser mà exercise nhóm process không chạy script đóng gói. Mitigation: nhóm process của exercise-tool.mjs chạy browser --help và thiếu playwright qua dist. Stop condition: chưa có evidence full trước khi đóng Epic thì ghi lại ở review Epic.
- **r6-smoke-tarball-not-run** (low) — pack:check xanh nhưng smoke:tarball (cần npm install từ registry) chưa chạy cho member 1. Tripwire: smoke:tarball đỏ ở bước assertToolCommand. Mitigation: chạy một lần ở verify của member cuối trước khi đóng Epic. Stop condition: đỏ thì không đóng Epic.

## Evidence

- `chk-tool-cli` — pass (2026-12-12 08:40:19 +07:00): pnpm exec vitest run test/integration/commands/tool.test.ts test/unit/core/tools/registry.test.ts — exit 0
- `chk-tool-safety` — pass (2026-12-12 08:40:23 +07:00): pnpm exec vitest run test/unit/core/tools/safety.test.ts test/unit/utils/tool-process.test.ts — exit 0
- `chk-tool-script-runner` — pass (2026-12-12 08:40:27 +07:00): pnpm exec vitest run test/unit/core/tools/script-runner.test.ts — exit 0
- `chk-tool-gates` — pass (2026-12-12 08:43:07 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-tool` — pass (2026-12-12 08:47:03 +07:00): node scripts/exercise-tool.mjs core — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-12 08:43:43 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-typecheck` — pass (2026-12-12 08:43:53 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-12 08:46:51 +07:00): pnpm test — exit 0
