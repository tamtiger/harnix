# Workflow báo ngay input sai thay vì bỏ qua im lặng

- **ID:** 20261226-182032-workflow-reports-bad-input
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** planning/planning
- **Created:** 2026-12-26 18:20:32 +07:00
- **Updated:** 2026-12-26 18:21:52 +07:00

**Verdict:** PENDING — 0/7 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/7 met or waived |
| Required checks | 0% | 0/6 passed |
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

## Acceptance criteria

- [ ] `ac-1` (pending): `harnix workflow --batch` lưu `cwd` của check đúng như `--set-check --cwd`
- [ ] `ac-2` (pending): `harnix workflow --batch` từ chối trường không hỗ trợ trong từng phần tử, nêu phần tử, tên trường và các trường hợp lệ; task không đổi
- [ ] `ac-3` (pending): Khai báo check có glob khớp 0 file vẫn được lưu và in một dòng `notice:` nêu glob đó
- [ ] `ac-4` (pending): Khi glob khớp 0 file có dấu `+` nối nhiều mẫu, `notice:` nêu cách viết lại chạy được; đường dẫn thật chứa `+` không bị nhắc
- [ ] `ac-5` (pending): Khai báo check có toán tử shell (`&&`, `||`, `|`, `;`) in `notice:` rằng check chạy không qua shell và nêu dạng thay thế; toán tử nằm trong dấu nháy không bị nhắc
- [ ] `ac-6` (pending): `harnix archive --task <id>` liệt kê, và với `--apply` cất, đúng một task `completed` hoặc `cancelled` không thuộc epic, không cần chờ số ngày; `--restore` đưa về được
- [ ] `ac-7` (pending): `harnix archive --task` từ chối task chưa kết thúc và task thuộc epic, kèm lý do và lệnh dùng được

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-batch` (focused): Batch giữ cwd và từ chối trường lạ — chưa chạy / not yet run
- [ ] `chk-input` (focused): Nhắc glob không khớp và toán tử shell khi khai báo check — chưa chạy / not yet run
- [ ] `chk-archive` (focused): Cất một task theo id — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu TypeScript — chưa chạy / not yet run

## Decisions

- **d-notice-not-reject** — Glob khớp 0 file chỉ được nhắc, không bị từ chối
  - _Why:_ File test thường chưa tồn tại khi lập kế hoạch
- **d-archive-one** — Cất task theo id thay vì xóa
  - _Why:_ Giữ quy tắc dữ liệu task thuộc người dùng và vẫn khôi phục được

## Residual risks

- **r-strict-batch** (low) — Script cũ truyền trường thừa vào batch sẽ bị từ chối. Dấu hiệu: lỗi trường không hỗ trợ. Giảm thiểu: lỗi nêu tên trường hợp lệ. Dừng: nếu một mẫu trong cookbook bị từ chối

## Evidence

_None recorded yet._
