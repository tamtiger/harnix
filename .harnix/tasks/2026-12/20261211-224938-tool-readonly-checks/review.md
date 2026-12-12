# Nhóm tool phân tích chỉ đọc

- **ID:** 20261211-224938-tool-readonly-checks
- **Mode:** full
- **Epic:** 20261211-224936-harnix-tool-suite
- **Status:** completed/finishing
- **Created:** 2026-12-11 22:49:38 +07:00
- **Updated:** 2026-12-12 09:08:43 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 10/10 passed |
| Residual risks | 3 | r1-guard-false-safety: medium, r2-secret-leak-in-output: high, r3-suite-worker-oom: low |

## Goal

Thêm năm tool phân tích chỉ đọc thuần TypeScript: precommit, guard (shell và sql), env-check, text-check, redact, không bao giờ in giá trị secret.

## Relevant paths

- `README.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-tool.mjs`
- `src/commands/tool.ts`
- `src/core/tools/**`
- `src/core/workflow/check-log.ts`
- `src/core/workflow/text-integrity.ts`
- `src/templates/harnix/**`
- `test/unit/core/tools/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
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
| `src/core/tools/env-check.ts` | added | - |
| `src/core/tools/guard-rules.ts` | added | - |
| `src/core/tools/guard.ts` | added | - |
| `src/core/tools/lockfile-sources.ts` | added | - |
| `src/core/tools/precommit-rules.ts` | added | - |
| `src/core/tools/precommit.ts` | added | - |
| `src/core/tools/redact.ts` | added | - |
| `src/core/tools/registry.ts` | added | - |
| `src/core/tools/run.ts` | added | - |
| `src/core/tools/safety.ts` | added | - |
| `src/core/tools/script-runner.ts` | added | - |
| `src/core/tools/text-check.ts` | added | - |
| `src/core/tools/text-files.ts` | added | - |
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
| `test/support/tool-run.ts` | added | - |
| `test/unit/cli-tool-command.test.ts` | added | - |
| `test/unit/core/tools/args.test.ts` | added | - |
| `test/unit/core/tools/env-check.test.ts` | added | - |
| `test/unit/core/tools/guard-rules.test.ts` | added | - |
| `test/unit/core/tools/guard.test.ts` | added | - |

_(14 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): harnix tool precommit [path...] chạy các bước chỉ đọc (dấu xung đột merge, secret theo mẫu có tiền tố nhà cung cấp, nguồn lockfile ngoài registry) và in JSON từng bước pass/fail kèm file:line; không bao giờ in giá trị secret; mã khác 0 khi có bước fail.
- [x] `ac-2` (met): harnix tool guard --command "<lệnh>" in JSON allow hoặc deny kèm tên rule cho lệnh phá hoại (xóa đệ quy gốc hoặc home, git push --force, git reset --hard...); với --kind sql bắt DROP, TRUNCATE, DELETE hoặc UPDATE không có WHERE, ALTER phá hoại; không bao giờ thực thi lệnh; mã khác 0 khi deny.
- [x] `ac-3` (met): harnix tool env-check [--env .env] [--example .env.example] báo khóa thiếu, thừa và giá trị rỗng, không bao giờ in giá trị; mã khác 0 khi thiếu khóa.
- [x] `ac-4` (met): harnix tool text-check <path...> báo file:line cho lỗi mã hóa tiếng Việt (mojibake), U+FFFD, BOM, trộn CRLF và LF, ký tự điều khiển lạ; chỉ đọc; tái dùng logic của text-integrity.ts.
- [x] `ac-5` (met): harnix tool redact [file] đọc stdin hoặc file và in văn bản đã che secret, đường dẫn máy, token, kèm số lần che theo loại; tái dùng logic che có sẵn của check-log và run-check; không ghi file.
- [x] `ac-6` (met): Bề mặt đồng bộ cho năm tool: catalog audit, README, mẫu hướng dẫn agent, ngân sách token; pnpm test:gates xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-12 09:07:31 +07:00)
- [x] `chk-tool-precommit` (focused): Tool precommit — pass (2026-12-12 09:04:46 +07:00)
- [x] `chk-tool-guard` (focused): Tool guard (shell và sql) — pass (2026-12-12 09:04:54 +07:00)
- [x] `chk-tool-env-check` (focused): Tool env-check — pass (2026-12-12 09:04:50 +07:00)
- [x] `chk-tool-text-check` (focused): Tool text-check — pass (2026-12-12 09:04:57 +07:00)
- [x] `chk-tool-redact` (focused): Tool redact — pass (2026-12-12 09:04:43 +07:00)
- [x] `chk-tool-gates` (focused): Test hợp đồng: catalog audit, docs, ngân sách token — pass (2026-12-12 09:05:12 +07:00)
- [x] `chk-exercise-tool` (focused): Exercise: chạy dist/cli.js tool thật cho năm tool trên repo mẫu tạm — pass (2026-12-12 08:54:32 +07:00)
- [x] `chk-lint` (full): Lint và format — pass (2026-12-12 09:08:11 +07:00)
- [x] `chk-typecheck` (full): Typecheck — pass (2026-12-12 09:08:19 +07:00)

## Decisions

- **d1-secret-values-never-printed** — precommit, env-check và redact không bao giờ in giá trị secret trong kết quả, lỗi hay log; chỉ in file, dòng, loại và số lần.
  - _Why:_ Hợp đồng chung của Epic và quy tắc secrets của AGENTS.md.
- **d2-no-typescript-runtime-dep** — precommit không import typescript (devDependency): dùng mẫu có tiền tố nhà cung cấp, nguồn tham khảo key_scan.py (Apache-2.0), và mẫu gán chung chỉ khi giá trị là chuỗi có nháy.
  - _Why:_ Package không có typescript lúc chạy; script gốc dùng nó để loại tham chiếu kiểu.
- **trace-door** — Cổng một chiều: lệnh công khai harnix tool và danh mục tool thành hợp đồng sau phát hành; Full, đã chạy pass 2 và 3.
  - _Why:_ Mỗi tool nằm sau một registry nên gỡ hoặc ẩn từng tool được trước khi phát hành bản minor; hợp đồng chung ở spec.md của Epic.

## Residual risks

- **r1-guard-false-safety** (medium) — guard hoặc precommit bị tin là rào chắn bảo mật nên bỏ sót lệnh hay secret. Tripwire: fixture lệnh phá hoại viết lại hoặc secret lạ qua mặt rule. Mitigation: tài liệu và mô tả tool nói đây là bộ lọc gợi ý, kèm danh sách rule. Stop condition: một fixture nghiêm trọng bị allow thì dừng và thiết kế lại rule.
- **r2-secret-leak-in-output** (high) — Đầu ra của precommit, env-check hoặc redact in lại giá trị secret. Tripwire: test d1 tìm chuỗi secret trong stdout thấy khớp. Mitigation: chỉ in tên rule, file:line, độ dài. Stop condition: còn một đường in giá trị thì không chuyển verifying.
- **r3-suite-worker-oom** (low) — Lần chạy check-suite đầu của member 2 hai lần liền chết vì V8 hết bộ nhớ vùng (Zone Allocation failed) ở một worker vitest, trong khi chạy trực tiếp pnpm exec vitest run --coverage qua 524 file. Tripwire: ERR_IPC_CHANNEL_CLOSED trong log. Mitigation: không tái hiện được và không có test hỏng; digest đổi sau khi bổ sung một test thật nên chạy lại xanh. Stop condition: gặp lại thì tìm test gây ra bằng vitest --reporter verbose trước khi chạy lại.

## Evidence

- `chk-tool-precommit` — pass (2026-12-12 09:04:46 +07:00): pnpm exec vitest run test/unit/core/tools/precommit.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-tool-guard` — pass (2026-12-12 09:04:54 +07:00): pnpm exec vitest run test/unit/core/tools/guard.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-tool-env-check` — pass (2026-12-12 09:04:50 +07:00): pnpm exec vitest run test/unit/core/tools/env-check.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-tool-text-check` — pass (2026-12-12 09:04:57 +07:00): pnpm exec vitest run test/unit/core/tools/text-check.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-tool-redact` — pass (2026-12-12 09:04:43 +07:00): pnpm exec vitest run test/unit/core/tools/redact.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-tool-gates` — pass (2026-12-12 09:05:12 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-exercise-tool` — pass (2026-12-12 08:54:32 +07:00): node scripts/exercise-tool.mjs readonly — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-12 09:08:11 +07:00): pnpm lint — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-typecheck` — pass (2026-12-12 09:08:19 +07:00): pnpm typecheck — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-12 09:07:31 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
