# Giữ nguyên file người dùng không phải UTF-8

- **ID:** 20261224-132222-preserve-non-utf8-user-files
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** completed/finishing
- **Created:** 2026-12-24 13:22:22 +07:00
- **Updated:** 2026-12-24 13:43:51 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 11/11 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 2 | risk-setup-now-red: medium, risk-baseline-hides: medium |

## Goal

Không lệnh Harnix nào đổi một byte của file người dùng mà nó không đọc được như UTF-8; lệnh nêu rõ file và cách xử lý

## Relevant paths

- `CHANGELOG.md`
- `README.md`
- `docs/GLOBAL_SETUP_REFACTOR_PLAN.md`
- `docs/HARNIX_PRD.md`
- `src/core/doctor`
- `src/core/global`
- `src/core/journal/learned-promote.ts`
- `src/core/managed/agents-block.ts`
- `src/core/managed/agents-file.ts`
- `src/core/workflow/plan-sync.ts`
- `src/utils/filesystem.ts`
- `test/integration/scenarios/non-utf8-user-files.test.ts`
- `test/unit/core/global`
- `test/unit/core/managed`
- `test/unit/utils/filesystem.test.ts`
- `test/workflow/docs-task-contract.test.ts`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -1 |
| `docs/GLOBAL_SETUP_REFACTOR_PLAN.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +7 / -0 |
| `docs/prompts/harnix-review-research-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/core/doctor/global-inspect.ts` | modified | +2 / -0 |
| `src/core/global/discovery.ts` | modified | +6 / -3 |
| `src/core/global/obsolete.ts` | modified | +2 / -1 |
| `src/core/global/reconcile.ts` | modified | +9 / -0 |
| `src/core/global/transaction.ts` | modified | +15 / -4 |
| `src/core/global/types.ts` | modified | +3 / -0 |
| `src/core/journal/learned-promote.ts` | modified | +5 / -9 |
| `src/core/managed/agents-file.ts` | modified | +15 / -17 |
| `src/core/workflow/plan-sync.ts` | modified | +14 / -15 |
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
| `src/utils/filesystem.ts` | modified | +26 / -0 |
| `test/integration/scenarios/non-utf8-user-files.test.ts` | added | - |
| `test/support/encodings.ts` | added | - |
| `test/unit/core/doctor/global-inspect.test.ts` | modified | +16 / -0 |
| `test/unit/core/global/discovery.test.ts` | modified | +10 / -0 |
| `test/unit/core/global/obsolete.test.ts` | modified | +11 / -0 |
| `test/unit/core/global/reconcile.test.ts` | modified | +41 / -0 |
| `test/unit/core/global/transaction.test.ts` | modified | +55 / -0 |
| `test/unit/core/journal/learned-promote.test.ts` | modified | +22 / -0 |
| `test/unit/core/managed/agents-file.test.ts` | modified | +22 / -1 |
| `test/unit/core/managed/project-files.test.ts` | modified | +9 / -0 |
| `test/unit/core/workflow/plan-sync.test.ts` | modified | +18 / -0 |
| `test/unit/utils/filesystem.test.ts` | modified | +38 / -1 |
| `test/workflow/docs-task-contract.test.ts` | modified | +12 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix setup --claude, --codex và --opencode để nguyên từng byte của CLAUDE.md, AGENTS.md, config.toml và settings.json khi file đó là latin1 hoặc UTF-16
- [x] `ac-2` (met): Khi gặp file như vậy, setup exit 1, liệt kê file trong preserved và cảnh báo nêu tên file cùng cách xử lý là lưu lại thành UTF-8
- [x] `ac-3` (met): harnix update để nguyên từng byte AGENTS.md dự án không phải UTF-8, không tạo backup, trả agentsFile.state là preserved kèm hint; exit code vẫn như các ca preserved khác
- [x] `ac-4` (met): File UTF-8, có hoặc không có BOM, vẫn được cài như trước: BOM và mọi byte ngoài khối Harnix giữ nguyên
- [x] `ac-5` (met): Khi một lần ghi lỗi giữa giao dịch, mọi file đã ghi trước đó trở lại đúng byte ban đầu, kể cả BOM
- [x] `ac-6` (met): update --global và doctor --fix --global để nguyên từng byte file đó và báo như setup
- [x] `ac-7` (met): uninstall --global --yes để nguyên từng byte file đó, liệt kê trong preserved và giữ quyền sở hữu; sau khi người dùng lưu lại UTF-8, chạy lại gỡ được khối Harnix
- [x] `ac-8` (met): learning --promote --apply và --retire từ chối với exit khác 0 khi .harnix/spec/learned.md không phải UTF-8, không đổi byte nào và không đổi trạng thái bài học
- [x] `ac-9` (met): workflow --tick từ chối khi plan.md không phải UTF-8 và để nguyên từng byte; --run-check vẫn ghi evidence mà không sửa plan.md đó
- [x] `ac-10` (met): doctor và doctor --global chạy hết và trả JSON hợp lệ khi gặp các file trên
- [x] `ac-11` (met): PRD, GLOBAL_SETUP_REFACTOR_PLAN và README nêu quy tắc từ chối file không phải UTF-8 cùng cách xử lý

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-24 13:43:21 +07:00)
- [x] `chk-global-encoding` (focused): Đọc chặt, đối soát, giao dịch, doctor toàn cục với latin1, UTF-16, BOM — pass (2026-12-24 13:37:25 +07:00)
- [x] `chk-project-encoding` (focused): AGENTS.md dự án, learned.md và plan.md không phải UTF-8 — pass (2026-12-24 13:37:32 +07:00)
- [x] `chk-exercise-encoding` (focused): Exercise: chạy CLI thật từ đầu đến cuối với home giả và so từng byte trước, sau — pass (2026-12-24 13:37:53 +07:00)
- [x] `chk-lifecycle-regression` (focused): 13 file từng timeout, chạy 3 worker và timeout 60 giây, để baseline của suite không che lỗi hồi quy — pass (2026-12-24 13:39:25 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh, gồm ca mới kiểm PRD nêu quy tắc UTF-8 — pass (2026-12-24 13:38:07 +07:00)
- [x] `check-lint` (full): Định dạng và ESLint — pass (2026-12-24 13:38:49 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu — pass (2026-12-24 13:38:16 +07:00)

## Decisions

- **refuse-non-utf8** — Từ chối và giữ nguyên file không phải UTF-8, không tự chuyển mã
  - _Why:_ Người dùng chốt 2026-12-24; đoán sai bảng mã cũng làm hỏng dữ liệu
- **separate-strict-reader** — Thêm hàm đọc chặt riêng, không đổi readOptionalText
  - _Why:_ manifest.ts và save-files.ts cũng dùng hàm cũ; trạng thái không đọc được phải khác undefined, vì undefined nghĩa là file chưa có và sẽ bị tạo đè
- **trace-door** — Cửa hai chiều: revert commit là đủ, không đổi schema hay định dạng dữ liệu
  - _Why:_ Chỉ thay ghi đè bằng từ chối

## Residual risks

- **risk-setup-now-red** (medium) — Người đang có file không phải UTF-8 sẽ thấy setup chuyển từ exit 0 sang exit 1. Chủ ý; thông báo phải nêu file và cách lưu lại.
- **risk-baseline-hides** (medium) — Baseline timeout có thể che lỗi thật trong đúng các test setup và uninstall. Dấu hiệu: test đỏ không phải timeout. Dừng và sửa khi chk-lifecycle-regression đỏ.

## Evidence

- `chk-global-encoding` — pass (2026-12-24 13:37:25 +07:00): pnpm exec vitest run test/unit/utils/filesystem.test.ts test/unit/core/global test/unit/core/doctor — exit 0
- `chk-project-encoding` — pass (2026-12-24 13:37:32 +07:00): pnpm exec vitest run test/unit/core/managed test/unit/core/journal/learned-promote.test.ts test/unit/core/workflow/plan-sync.test.ts — exit 0
- `chk-exercise-encoding` — pass (2026-12-24 13:37:53 +07:00): pnpm exec vitest run test/integration/scenarios/non-utf8-user-files.test.ts — exit 0
- `chk-gates` — pass (2026-12-24 13:38:07 +07:00): pnpm test:gates — exit 0
- `check-typecheck` — pass (2026-12-24 13:38:16 +07:00): pnpm typecheck — exit 0
- `check-lint` — pass (2026-12-24 13:38:49 +07:00): pnpm lint — exit 0
- `chk-lifecycle-regression` — pass (2026-12-24 13:39:25 +07:00): pnpm exec vitest run --maxWorkers=3 --testTimeout=60000 test/integration/commands/global-doctor.test.ts test/integration/scenarios/cli-lifecycle.test.ts test/integration/scenarios/doctor-global.tes... — exit 0
- `check-suite` — pass (2026-12-24 13:43:21 +07:00): pnpm test — exit 0
