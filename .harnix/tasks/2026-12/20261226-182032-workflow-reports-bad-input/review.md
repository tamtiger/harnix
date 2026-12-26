# Workflow báo ngay input sai thay vì bỏ qua im lặng

- **ID:** 20261226-182032-workflow-reports-bad-input
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** completed/finishing
- **Created:** 2026-12-26 18:20:32 +07:00
- **Updated:** 2026-12-26 22:35:40 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 1 | r-strict-batch: low |

## Goal

Workflow báo ngay input sai thay vì bỏ qua im lặng

## Relevant paths

- `docs/HARNIX_WORKFLOW.md`
- `src/commands/archive.ts`
- `src/core/workflow/batch-apply.ts`
- `src/core/workflow/batch-validate.ts`
- `src/core/workflow/check-config-edit.ts`
- `src/core/workflow/schema.ts`
- `src/templates/harnix/workflow.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `test/unit/cli-archive-command.test.ts` | modified | +2 / -2 |
| `test/workflow/behavior-snapshot.golden.json` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix workflow --batch` lưu `cwd` của check đúng như `--set-check --cwd`
- [x] `ac-2` (met): `harnix workflow --batch` từ chối trường không hỗ trợ trong từng phần tử, nêu phần tử, tên trường và các trường hợp lệ; task không đổi
- [x] `ac-3` (met): Khai báo check có glob khớp 0 file vẫn được lưu và in một dòng `notice:` nêu glob đó
- [x] `ac-4` (met): Khi glob khớp 0 file có dấu `+` nối nhiều mẫu, `notice:` nêu cách viết lại chạy được; đường dẫn thật chứa `+` không bị nhắc
- [x] `ac-5` (met): Khai báo check có toán tử shell (`&&`, `||`, `|`, `;`) in `notice:` rằng check chạy không qua shell và nêu dạng thay thế; toán tử nằm trong dấu nháy không bị nhắc
- [x] `ac-6` (met): `harnix archive --task <id>` liệt kê, và với `--apply` cất, đúng một task `completed` hoặc `cancelled` không thuộc epic, không cần chờ số ngày; `--restore` đưa về được
- [x] `ac-7` (met): `harnix archive --task` từ chối task chưa kết thúc và task thuộc epic, kèm lý do và lệnh dùng được

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 22:34:09 +07:00)
- [x] `chk-batch` (focused): Batch giữ cwd và từ chối trường lạ — pass (2026-12-26 22:29:43 +07:00)
- [x] `chk-input` (focused): Nhắc glob không khớp và toán tử shell khi khai báo check — pass (2026-12-26 22:31:25 +07:00)
- [x] `chk-archive` (focused): Cất một task theo id — pass (2026-12-26 22:30:24 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-26 22:34:54 +07:00)
- [x] `chk-types` (full): Kiểm kiểu TypeScript — pass (2026-12-26 22:35:10 +07:00)

## Decisions

- **d-notice-not-reject** — Glob khớp 0 file chỉ được nhắc, không bị từ chối
  - _Why:_ File test thường chưa tồn tại khi lập kế hoạch
- **d-archive-one** — Cất task theo id thay vì xóa
  - _Why:_ Giữ quy tắc dữ liệu task thuộc người dùng và vẫn khôi phục được

## Residual risks

- **r-strict-batch** (low) — Script cũ truyền trường thừa vào batch sẽ bị từ chối. Dấu hiệu: lỗi trường không hỗ trợ. Giảm thiểu: lỗi nêu tên trường hợp lệ. Dừng: nếu một mẫu trong cookbook bị từ chối

## Evidence

- `chk-batch` — pass (2026-12-26 22:29:43 +07:00): pnpm exec vitest run test/unit/core/workflow/batch.test.ts test/unit/core/workflow/batch-apply.test.ts test/unit/core/workflow/batch-validate.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-input` — pass (2026-12-26 22:31:25 +07:00): pnpm exec vitest run test/unit/core/workflow test/unit/commands/workflow-handlers.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-archive` — pass (2026-12-26 22:30:24 +07:00): pnpm exec vitest run test/unit/commands test/unit/core/tasks test/integration/commands — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-26 22:34:09 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-26 22:34:54 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-26 22:35:10 +07:00): pnpm typecheck — exit 0
