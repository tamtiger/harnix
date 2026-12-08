# Sửa công cụ epic: member Full, đổi chế độ và cảnh báo gộp

- **ID:** 20261208-143057-epic-tooling-full-members
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-08 14:30:57 +07:00
- **Updated:** 2026-12-08 14:50:01 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 3 | r-new-flag-surface: medium, r-file-cap: medium, r-exercise-mode: low |

## Goal

Sửa các lỗi công cụ khiến epic toàn member Lite: thêm --init-epic --mode, --set-mode và cảnh báo gộp đúng lúc, đúng đối tượng

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/cli-workflow-commands.ts`
- `src/commands/workflow-command.ts`
- `src/commands/workflow-flags.ts`
- `src/commands/workflow-handlers.ts`
- `src/core/workflow/actions.ts`
- `src/core/workflow/epic-merge-advisory.ts`
- `src/core/workflow/init-epic.ts`
- `src/skills/harnix-plan/references/epic.md`
- `src/templates/harnix/workflow.md`
- `test/integration/commands/epic.test.ts`
- `test/unit/core/workflow`
- `test/workflow`

## Relevant specs

- `docs/HARNIX_WORKFLOW.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -2 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `src/commands/workflow-command.ts` | modified | +2 / -1 |
| `src/commands/workflow-flag-owners.ts` | modified | +3 / -2 |
| `src/commands/workflow-flags.ts` | modified | +1 / -0 |
| `src/commands/workflow-lifecycle-handlers.ts` | modified | +9 / -2 |
| `src/core/epics/members.ts` | modified | +7 / -1 |
| `src/core/workflow/actions.ts` | modified | +1 / -0 |
| `src/core/workflow/epic-init-advisory.ts` | added | - |
| `src/core/workflow/epic-merge-advisory.ts` | modified | +11 / -5 |
| `src/core/workflow/index.ts` | modified | +1 / -0 |
| `src/core/workflow/init-epic.ts` | modified | +28 / -3 |
| `src/core/workflow/schema.ts` | modified | +3 / -1 |
| `src/core/workflow/set-mode.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/epic.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/cookbook-commands.md` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +2 / -1 |
| `test/integration/commands/workflow-lifecycle-handlers.test.ts` | modified | +71 / -0 |
| `test/unit/commands/workflow-handlers.test.ts` | modified | +1 / -0 |
| `test/unit/commands/workflow-lifecycle-handlers.test.ts` | modified | +2 / -1 |
| `test/unit/core/workflow/epic-init-advisory.test.ts` | added | - |
| `test/unit/core/workflow/epic-merge-advisory.test.ts` | modified | +20 / -0 |
| `test/unit/core/workflow/index.test.ts` | modified | +1 / -0 |
| `test/unit/core/workflow/init-epic.test.ts` | modified | +61 / -1 |
| `test/unit/core/workflow/set-mode.test.ts` | added | - |
| `test/workflow/behavior-snapshot.golden.json` | modified | +4 / -1 |
| `test/workflow/cli-contract.test.ts` | modified | +1 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix workflow --init-epic ... --mode full` tạo mọi member ở chế độ Full (member đầu có sẵn `prd.md` và `plan.md` mẫu); không có cờ thì vẫn là Lite như hiện nay; giá trị khác `lite` hoặc `full` bị từ chối kèm hint nêu hai giá trị hợp lệ.
- [x] `ac-2` (met): Cờ mới `harnix workflow --set-mode <lite|full> [--task <id>]` đổi chế độ của task còn ở `planning` mà không phải tạo lại task hay chuyển pointer; đổi Lite sang Full không làm mất tiêu chí, check, quyết định hay rủi ro; giá trị trùng chế độ hiện tại là no-op kèm `notice:`; hạ Full xuống Lite bị từ chối kèm hint (hợp đồng save hiện có không cho hạ); task đã qua planning bị từ chối kèm hint dùng replan; id sai liệt kê id hợp lệ.
- [x] `ac-3` (met): Khi tạo epic (kể cả `--dry-run`) với từ 3 member trở lên mà mọi member là Lite, `--init-epic` in một `notice:` nêu cách chọn Full (`--mode full` hoặc `--set-mode full`) và cách gộp member cùng module; cảnh báo gộp (`epicMergeAdvisories`) cũng chạy ngay lúc tạo chứ không chỉ ở `ready/ready`; cảnh báo chỉ tính member Lite và bỏ qua check dùng chung bắt buộc của mọi task (`check-suite`, phạm vi full), nên epic toàn member Full không còn bị nhắc gộp sai; không đổi kết quả, exit code hay bản ghi.
- [x] `ac-4` (met): Logic mới nằm trong module riêng, `init-epic.ts` và các file wiring không vượt trần 300 dòng và độ phức tạp 20; bảng action, `--schema`, test hợp đồng CLI và golden snapshot chỉ thêm đúng chuỗi mới; `src/templates/harnix/workflow.md` (cookbook) và reference `harnix-plan --reference epic` nêu `--mode full` và `--set-mode`, đã chạy `pnpm selfhost:sync`; AGENTS.md, PRD và workflow ghi các cờ mới; `pnpm test:gates` xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 14:48:40 +07:00)
- [x] `chk-epic-init-unit` (focused): Test init-epic với chế độ Full, set-mode, cảnh báo gộp và hợp đồng CLI — pass (2026-12-08 14:49:22 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: kiến trúc, tài liệu, golden, ngân sách — pass (2026-12-08 14:49:35 +07:00)

## Decisions

- **d-epic-members-mode** — Sửa gốc việc epic toàn member Lite: `--init-epic` thêm `--mode`, thêm `--set-mode` để đổi chế độ task đang planning, và cảnh báo gộp chạy lúc tạo epic. Mặc định không có cờ giữ nguyên Lite để không đổi hành vi hiện có.
  - _Why:_ Nguyên nhân đã xác minh trong mã: `initEpicWorkflow` gọi `prepareInitTask` không truyền mode nên mọi member là Lite; `workflow --save` chỉ sửa task đang active nên không đổi được chế độ task khác; `epicMergeAdvisories` chỉ chạy ở ready/ready và nhắc gộp sai khi các member Full cùng dùng check-suite.
- **d-first-in-order** — Member này chạy đầu tiên trong epic (đặt bằng `--epic-order`) để các epic sau dùng được `--mode full`.
  - _Why:_ Sửa công cụ tạo epic trước khi làm các member còn lại.
- **d-bump** — Bump `pnpm version:sync 2.43.0-dev.1 --summary <text> --kind fixed` và cập nhật CHANGELOG khi implement; chạy `pnpm selfhost:sync` vì template workflow đổi.
  - _Why:_ Chính sách phiên bản của epic: member không cuối dùng pre-release X.Y.0-dev.N; member này chạy đầu.
- **d-no-downgrade** — --set-mode chỉ nâng Lite lên Full; Full sang Lite bị từ chối vì workflow save đã cấm hạ chế độ.
  - _Why:_ Giữ nguyên hợp đồng hiện có của save (validateAgainstExisting); không thêm đường hạ chế độ.
- **d-epic-advisory-scope** — Cảnh báo gộp chỉ tính member Lite và bỏ qua check phạm vi full khi tìm check dùng chung; trường scope thêm vào EpicMemberRequiredCheck là tùy chọn.
  - _Why:_ Check-suite là check bắt buộc mặc định của mọi task nên không phản ánh việc gộp được; một epic toàn Full đã là dạng đã gộp.

## Residual risks

- **r-new-flag-surface** (medium) — Thêm cờ `--set-mode` và `--mode` đổi bề mặt CLI: phải cập nhật bảng action, `--schema`, golden, cookbook trong workflow.md và test hợp đồng cùng lúc; quên một nơi chỉ lộ ra ở suite cuối.
- **r-file-cap** (medium) — `workflow-command.ts` và `workflow-flags.ts` sát trần 300 dòng; logic mới phải nằm trong module mới.
- **r-exercise-mode** (low) — Exercise chạy CLI đã build trong thư mục tạm: --init-epic --mode full, --set-mode (nâng, no-op, hạ bị từ chối, id lạ) và notice gộp đều đúng; lỗi giá trị --mode của --init-epic nhắc '--init --mode' vì dùng chung kiểm của --init (thông điệp vẫn nêu lite hoặc full).

## Evidence

- `chk-epic-init-unit` — pass (2026-12-08 14:49:22 +07:00): pnpm vitest run test/unit/core/workflow/init-epic.test.ts test/unit/core/workflow/epic-merge-advisory.test.ts test/unit/core/workflow/actions.test.ts test/integration/commands/epic.test.ts test/wor... — exit 0 _(4 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-08 14:49:35 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-08 14:48:40 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
