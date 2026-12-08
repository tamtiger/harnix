# Advisory chuyển trạng thái và khởi tạo epic với member Full

- **ID:** 20261208-141753-transition-advisories-pack
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** planning/planning
- **Created:** 2026-12-08 14:17:53 +07:00
- **Updated:** 2026-12-08 14:31:38 +07:00

**Verdict:** PENDING — 0/4 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/4 met or waived |
| Required checks | 0% | 0/3 passed |
| Residual risks | 2 | r-false-positive: low, r-git-cost: low |

## Goal

Thêm advisory cỡ diff, lý do bỏ qua và từ mơ hồ; sửa công cụ epic để tạo member Full (--mode, --set-mode, cảnh báo gộp lúc tạo)

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/core/workflow/git-advisories.ts`
- `src/core/workflow/transition-advisories.ts`
- `src/templates/harnix/workflow.md`
- `test/unit/core/workflow`
- `test/workflow`

## Relevant specs

- `docs/HARNIX_WORKFLOW.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): Khi chuyển `verifying/finishing` (kể cả `--dry-run`), nếu `git diff --numstat HEAD --ignore-all-space` cộng các file chưa theo dõi (bỏ `.harnix/`) vượt 400 dòng đổi, 8 file hoặc 200 dòng trong một file thì `advisories` có một dòng cảnh báo nêu số đo và ngưỡng; không đổi `valid`, exit code hay TaskRecord; im lặng khi không có Git.
- [ ] `ac-2` (pending): Khi Git có mặt nhưng một lệnh đọc lỗi hoặc quá thời gian, advisory liên quan không biến mất âm thầm: `advisories` có một dòng nêu lý do thuộc từ vựng đóng (`git-timeout`, `git-failed`); khi không có Git thì vẫn im lặng.
- [ ] `ac-3` (pending): Khi vào `ready/ready` (kể cả `--dry-run`), tiêu chí chứa từ mơ hồ mà không kèm lệnh, con số hay đường dẫn (ví dụ 'tốt hơn', 'sạch hơn', 'better', 'cleaner') nhận một advisory trỏ tới quy tắc Done means; đây chỉ là gợi ý không chặn và không gắn cờ tiêu chí đã có lệnh, số hay đường dẫn cụ thể.
- [ ] `ac-7` (pending): Mỗi advisory mới nằm trong module riêng, `transition-advisories.ts` không vượt trần 300 dòng và độ phức tạp 20; test hợp đồng CLI và golden snapshot chỉ thêm đúng chuỗi mới; `src/templates/harnix/workflow.md` nêu các advisory mới, đã chạy `pnpm selfhost:sync`; AGENTS.md, PRD và workflow ghi các advisory mới; `pnpm test:gates` xanh.

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-advisories-unit` (focused): Test advisory cỡ diff, lý do bỏ qua và từ mơ hồ cùng các advisory hiện có — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Các test hợp đồng nhanh: kiến trúc, tài liệu, golden, ngân sách — chưa chạy / not yet run

## Decisions

- **d-advisory-only** — Các advisory ở member này chỉ là thông tin: nằm trong `advisories` của --dry-run và in `notice:` trên stderr khi chuyển thật, không đổi `valid`, exit code hay TaskRecord.
  - _Why:_ Hợp đồng advisory hiện có (từ 2.40.0-dev.2) trong AGENTS.md.
- **d-thresholds** — Ngưỡng 400 dòng, 8 file, 200 dòng một file là hằng số cố định, chưa cho cấu hình trong `.harnix/config.yaml`.
  - _Why:_ Giá trị mượn từ simplify-gate của AgentKit, chưa kiểm chứng trên lịch sử repo; thêm khóa cấu hình sẽ đổi hợp đồng đóng băng. Ghi kết quả đo khi verify để chỉnh sau.
- **d-bump** — Bump pnpm version:sync 2.43.0-dev.2 --summary <text> --kind added và cập nhật CHANGELOG khi implement; chạy pnpm selfhost:sync vì template workflow đổi.
  - _Why:_ Chính sách phiên bản của epic; member này chạy thứ hai sau member sửa công cụ epic.

## Residual risks

- **r-false-positive** (low) — Danh sách từ mơ hồ có thể gắn cờ nhầm; giữ danh sách ngắn, chỉ cảnh báo.
- **r-git-cost** (low) — Thêm lệnh git ở finishing: mỗi lệnh tối đa 2 giây, dùng chung bộ chạy git được tiêm của git-advisories, không chạy shell.

## Evidence

_None recorded yet._
