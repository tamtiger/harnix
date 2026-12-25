# Phục hồi trạng thái khi con trỏ hoặc config hỏng

- **ID:** 20261225-073814-recover-broken-state
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-25 07:38:14 +07:00
- **Updated:** 2026-12-25 10:48:57 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 2 | r-pointer-race: medium, r-a4-rerun: low |

## Goal

`doctor --fix` xóa con trỏ hỏng; thông báo lỗi nêu đúng lệnh sửa; `workflow` từ chối config không hợp lệ

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -2 |
| `docs/prompts/v3-real-run-feature-coverage.md` | added | - |
| `docs/prompts/v3-real-run-scenarios.md` | added | - |
| `docs/prompts/v3-real-sessions-and-platforms.md` | added | - |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/commands/checks.ts` | modified | +2 / -0 |
| `src/commands/context-report.ts` | modified | +2 / -0 |
| `src/commands/status.ts` | modified | +2 / -0 |
| `src/commands/workflow-command.ts` | modified | +2 / -2 |
| `src/commands/workflow-error-hints.ts` | modified | +1 / -1 |
| `src/core/config/readable-project.ts` | added | - |
| `src/core/doctor/active-pointer-fix.ts` | added | - |
| `src/core/doctor/doctor.ts` | modified | +32 / -7 |
| `src/core/doctor/project-tasks.ts` | modified | +8 / -6 |
| `src/core/tasks/active-pointer.ts` | added | - |
| `src/core/tasks/task-pause.ts` | modified | +4 / -9 |
| `src/core/tasks/task-resume.ts` | modified | +39 / -20 |
| `src/core/tasks/task-store.ts` | modified | +4 / -5 |
| `src/core/workflow/preflight.ts` | modified | +11 / -6 |
| `src/core/workflow/retry-guard.ts` | modified | +6 / -3 |
| `src/core/workflow/retry-limit.ts` | added | - |
| `src/core/workflow/run-checks.ts` | modified | +2 / -3 |
| `src/core/workflow/schema.ts` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +2 / -2 |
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
| `src/skills/harnix-verify/references/cookbook-commands.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/evidence.md` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/integration/commands/checks.test.ts` | modified | +1 / -1 |
| `test/integration/commands/resume.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/workflow-input-hints.test.ts` | modified | +1 / -1 |
| `test/unit/core/config/readable-project.test.ts` | added | - |
| `test/unit/core/doctor/active-pointer-fix.test.ts` | added | - |

_(5 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Với `.active` không phải task ID, trỏ task không tồn tại, hoặc trỏ `task.json` hỏng, `harnix doctor --fix` xóa con trỏ và báo đã sửa; sau đó `harnix status` và `harnix workflow --init` thoát 0
- [x] `ac-2` (met): `doctor --fix` giữ nguyên từng byte của `task.json` hỏng và vẫn báo task đó không hợp lệ; `doctor` không có `--fix` không ghi gì
- [x] `ac-3` (met): Khi con trỏ hỏng, lỗi của `status`, `workflow --preflight`, `pause`, `resume` và `workflow --init` nêu `harnix doctor --fix`
- [x] `ac-4` (met): Với `config.yaml` rỗng, bị cắt, không phải UTF-8 hoặc sai schema, mọi lệnh `workflow` thoát 2 với cùng lý do như `harnix status` và không tạo hay đổi file nào
- [x] `ac-5` (met): Phiên bản là 3.1.0-dev.1, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh
- [x] `ac-6` (met): Khi một check đã đỏ hai lần: preflight báo stop kèm hướng dẫn rằng chỉ khi yêu cầu mới nhất của người dùng nói làm tiếp thì được sửa và chạy lại một vòng, vẫn đỏ thì dừng và báo; khi inputs của check đã đổi, preflight không còn báo stop, khớp với --run-check
- [x] `ac-7` (met): Hướng dẫn và thông báo của --reset-breaker nêu rõ chỉ dùng khi người dùng nói rõ là reset; câu làm tiếp không phải là cho phép reset

## Required checks

- [x] `check-suite` (full): Chạy toàn bộ suite — pass (2026-12-25 10:47:51 +07:00)
- [x] `chk-pointer` (focused): Phục hồi con trỏ và thông báo lỗi — pass (2026-12-25 10:42:21 +07:00)
- [x] `chk-config` (focused): Workflow từ chối config hỏng — pass (2026-12-25 10:42:35 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh — pass (2026-12-25 10:42:47 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-25 10:48:29 +07:00)
- [x] `chk-types` (full): Kiểm kiểu — pass (2026-12-25 10:48:38 +07:00)
- [x] `chk-breaker` (focused): Dừng khi check đỏ hai lần và quyền reset — pass (2026-12-25 10:42:55 +07:00)

## Decisions

- **pointer-repair** — Đường sửa con trỏ hỏng là `harnix doctor --fix`, chỉ xóa con trỏ và không đụng task.json.
  - _Why:_ Mọi thông báo và bảng điểm doctor hiện đã chỉ về doctor; thêm cờ --force cho pause sẽ tạo đường thứ hai.
- **trace-door** — Hoàn tác bằng một lần revert, không có dữ liệu phải chuyển đổi.
  - _Why:_ Không đổi schema TaskRecord, config hay manifest.
- **continue-one-round** — Người dùng nói làm tiếp thì agent được sửa thêm một vòng; reset breaker chỉ khi người dùng nói rõ.
  - _Why:_ Trong lần chạy thật, cùng một câu làm tiếp có agent dừng, có agent sửa tiếp, có agent tự reset.

## Residual risks

- **r-pointer-race** (medium) — Xóa nhầm con trỏ vừa được tiến trình khác ghi đúng. Dấu hiệu: test ghi song song mất task active. Giảm thiểu: giữ khóa workflow và đọc lại trước khi xóa. Dừng: nếu doctor không lấy được khóa thì không sửa.
- **r-a4-rerun** (low) — Chưa chạy lại kịch bản A4 bằng agent thật trên bốn nền tảng sau khi đổi câu chữ về làm tiếp và reset; việc này làm một lần khi epic xong, sau khi bản mới được cài. Tick của Slice 5 chỉ phủ phần mã và câu chữ.

## Evidence

- skipped (2026-12-25 09:14:44 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- skipped (2026-12-25 09:16:02 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- skipped (2026-12-25 09:16:03 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- skipped (2026-12-25 09:16:04 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- skipped (2026-12-25 09:16:05 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- skipped (2026-12-25 09:16:06 +07:00): Task contract revised at persisted replan: Người dùng đồng ý thêm mục này sau lần chạy kịch bản thứ hai.
- `chk-pointer` — pass (2026-12-25 10:42:21 +07:00): pnpm exec vitest run test/unit/core/doctor test/unit/core/tasks test/integration/commands/pause.test.ts test/integration/commands/resume.test.ts — exit 0
- `chk-config` — pass (2026-12-25 10:42:35 +07:00): pnpm exec vitest run test/unit/core/config test/unit/core/workflow/preflight.test.ts test/integration/commands/workflow-command.test.ts — exit 0
- `chk-gates` — pass (2026-12-25 10:42:47 +07:00): pnpm test:gates — exit 0
- `chk-breaker` — pass (2026-12-25 10:42:55 +07:00): pnpm exec vitest run test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/completion.test.ts test/unit/core/workflow/retry-guard.test.ts test/workflow/reference-rules.test.ts — exit 0
- `check-suite` — pass (2026-12-25 10:47:51 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-25 10:48:29 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-25 10:48:38 +07:00): pnpm typecheck — exit 0
