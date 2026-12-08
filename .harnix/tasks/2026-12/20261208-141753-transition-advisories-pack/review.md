# Advisory chuyển trạng thái: cỡ diff, lý do bỏ qua và từ mơ hồ

- **ID:** 20261208-141753-transition-advisories-pack
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-08 14:17:53 +07:00
- **Updated:** 2026-12-08 15:01:44 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 5 | r-false-positive: low, r-git-cost: low, r-dirty-tree: low, r-existing-tests: low, r-exercise-2: low |

## Goal

Thêm ba advisory chỉ thông tin: cỡ diff ở verifying/finishing, lý do bỏ qua khi Git lỗi, và từ mơ hồ ở ready/ready

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/core/workflow/diff-size-advisory.ts`
- `src/core/workflow/git-advisories.ts`
- `src/core/workflow/git-skip-reason.ts`
- `src/core/workflow/secret-scan-changes.ts`
- `src/core/workflow/transition-advisories.ts`
- `src/core/workflow/vague-criteria-advisory.ts`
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
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/workflow/diff-size-advisory.ts` | added | - |
| `src/core/workflow/git-advisories.ts` | modified | +7 / -6 |
| `src/core/workflow/git-skip-reason.ts` | added | - |
| `src/core/workflow/secret-scan-changes.ts` | modified | +33 / -10 |
| `src/core/workflow/transition-advisories.ts` | modified | +6 / -3 |
| `src/core/workflow/vague-criteria-advisory.ts` | added | - |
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
| `test/unit/core/workflow/diff-size-advisory.test.ts` | added | - |
| `test/unit/core/workflow/git-advisories.test.ts` | modified | +25 / -0 |
| `test/unit/core/workflow/git-skip-reason.test.ts` | added | - |
| `test/unit/core/workflow/secret-scan-changes.test.ts` | modified | +24 / -1 |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +32 / -0 |
| `test/unit/core/workflow/vague-criteria-advisory.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Khi chuyển `verifying/finishing` (kể cả `--dry-run`), nếu `git diff --numstat HEAD --ignore-all-space` cộng các file chưa theo dõi (bỏ `.harnix/`) vượt 400 dòng đổi, 8 file hoặc 200 dòng trong một file thì `advisories` có một dòng cảnh báo nêu số đo và ngưỡng; không đổi `valid`, exit code hay TaskRecord; im lặng khi không có Git.
- [x] `ac-2` (met): Khi Git có mặt nhưng một lệnh đọc lỗi hoặc quá thời gian, advisory liên quan không biến mất âm thầm: `advisories` có một dòng nêu lý do thuộc từ vựng đóng (`git-timeout`, `git-failed`); khi không có Git thì vẫn im lặng.
- [x] `ac-3` (met): Khi vào `ready/ready` (kể cả `--dry-run`), tiêu chí chứa từ mơ hồ (ví dụ 'tốt hơn', 'sạch hơn', 'better', 'cleaner') mà không kèm lệnh, con số hay đường dẫn nhận một advisory liệt kê id tiêu chí và trỏ tới quy tắc ngưỡng ở mục Criteria của `harnix skill harnix-plan --reference ready-review`; chỉ là gợi ý không chặn, không đổi `valid`, exit code hay TaskRecord, và không gắn cờ tiêu chí đã có lệnh, số hay đường dẫn cụ thể.
- [x] `ac-7` (met): Mỗi advisory mới nằm trong module riêng (`diff-size-advisory.ts`, `vague-criteria-advisory.ts`, `git-skip-reason.ts`), `transition-advisories.ts` và `git-advisories.ts` không vượt trần 300 dòng và độ phức tạp 20; AGENTS.md, PRD và workflow ghi các advisory mới; `pnpm test:gates` xanh (template `workflow.md` giữ nguyên vì sát trần token).

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 15:01:18 +07:00)
- [x] `chk-advisories-unit` (focused): Test advisory cỡ diff, lý do bỏ qua và từ mơ hồ cùng các advisory hiện có — pass (2026-12-08 14:58:59 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: kiến trúc, tài liệu, golden, ngân sách — pass (2026-12-08 14:59:11 +07:00)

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
- **r-dirty-tree** (low) — Advisory cỡ diff so cả cây làm việc với HEAD nên một epic có nhiều task chưa commit cũng vượt ngưỡng; chỉ là gợi ý thông tin, ngưỡng cố định chưa cho cấu hình.
- **r-existing-tests** (low) — Runner git giả trong test hiện có trả cùng một chuỗi cho mọi lệnh khác nên phần phân tích numstat phải bỏ qua dòng không đúng khuôn để không sinh advisory sai.
- **r-exercise-2** (low) — Exercise chạy CLI đã build trong thư mục tạm: advisory từ mơ hồ ở ready/ready và cỡ diff 450 dòng ở verifying/finishing đúng; đường git-timeout/git-failed chỉ kiểm bằng test đơn vị vì khó tái hiện timeout thật. Câu chữ nhỏ: 'use' khi chỉ một tiêu chí và 'in 1 files'.

## Evidence

- `chk-advisories-unit` — pass (2026-12-08 14:58:59 +07:00): pnpm vitest run test/unit/core/workflow/diff-size-advisory.test.ts test/unit/core/workflow/vague-criteria-advisory.test.ts test/unit/core/workflow/git-skip-reason.test.ts test/unit/core/workflow/tr... — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-08 14:59:11 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-08 15:01:18 +07:00): pnpm test — exit 0
