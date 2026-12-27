# Trang review.md và epic.md dễ đọc, không giấu check đỏ

**Kết luận:** Đã xong, đạt 4/4 tiêu chí, 4/4 check bắt buộc.

- **ID:** `20261227-220137-readable-task-pages` (lite, completed/finishing)
- **Tạo:** 2026-12-27 22:01:37 +07:00
- **Cập nhật:** 2026-12-27 22:33:16 +07:00

## Mục tiêu

Người dùng mở file là biết ngay task xong chưa, còn gì phải quyết và mỗi tiêu chí được kiểm bằng gì

## Tiêu chí

- [x] `ac-1` (đạt): review.md của task đã xong mà còn check bắt buộc đỏ thì phần kết luận nêu tên check và lý do được cho phép
  - Kiểm bằng: `chk-pages`, `chk-tools`
- [x] `ac-2` (đạt): review.md đưa kết luận, tiêu chí, check, rủi ro lên trước danh sách file, không lặp mục tiêu trùng tên task, và gom file đã đổi theo thư mục có số dòng thật cho cả file mới
  - Kiểm bằng: `chk-pages`
- [x] `ac-3` (đạt): epic.md nêu tiến độ, giờ cập nhật theo task mới nhất và nội dung từng tiêu chí, mỗi tên task chỉ xuất hiện một lần ngoài bảng
  - Kiểm bằng: `chk-pages`
- [x] `ac-4` (đạt): office-text báo rõ file không tồn tại thay vì in lỗi hệ thống thô
  - Kiểm bằng: `chk-tools`

## Check

- [x] `check-lint`: Lint của dự án phải xanh — đạt (2026-12-27 22:24:34 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-27 22:28:12 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-pages` — đạt (2026-12-27 22:23:04 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tasks test/unit/core/epics test/integration/scenarios/review-code-impact.test.ts`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `chk-tools`: Công cụ đi kèm và status báo đúng — đạt (2026-12-27 22:23:18 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tools test/unit/core/status.test.ts test/unit/utils`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_

Ghi nhận khác:

- 2026-12-27 22:12:21 +07:00: Task contract revised at persisted replan: Bổ sung các lỗi nhỏ tìm thấy khi chạy thật cùng đợt review, chưa có tiêu chí phủ
- 2026-12-27 22:12:22 +07:00: Task contract revised at persisted replan: Bổ sung các lỗi nhỏ tìm thấy khi chạy thật cùng đợt review, chưa có tiêu chí phủ
- 2026-12-27 22:22:48 +07:00: Task contract revised at persisted replan: Phần đổi output JSON của run-summary, text-check và status đã gỡ ra, chờ người dùng duyệt

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 14 | +14 / -14 |
| `src/core/` | 7 | +342 / -241 |
| `test/unit/` | 7 | +236 / -119 |
| `./` | 3 | +9 / -3 |
| `test/workflow/` | 3 | +10 / -10 |
| `docs/` | 2 | +3 / -3 |
| `docs/prompts/` | 1 | +153 / -0 |
| `test/integration/` | 1 | +5 / -5 |

<details>
<summary>Từng file (38)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +2 / -2 |
| `docs/HARNIX_PRD.md` | sửa | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +2 / -2 |
| `docs/prompts/whole-repo-review-by-use.md` | mới | +153 / -0 |
| `package.json` | sửa | +1 / -1 |
| `src/core/epics/epic.ts` | sửa | +59 / -43 |
| `src/core/epics/members.ts` | sửa | +5 / -0 |
| `src/core/tasks/code-impact.ts` | sửa | +57 / -3 |
| `src/core/tasks/task-review-impact.ts` | mới | +52 / -0 |
| `src/core/tasks/task-review.ts` | sửa | +161 / -191 |
| `src/core/tasks/task-store.ts` | sửa | +5 / -3 |
| `src/core/tools/office-text.ts` | sửa | +3 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | sửa | +1 / -1 |
| `test/integration/scenarios/review-code-impact.test.ts` | sửa | +5 / -5 |
| `test/unit/core/epics/epic.test.ts` | sửa | +20 / -25 |
| `test/unit/core/tasks/code-impact.test.ts` | sửa | +47 / -0 |
| `test/unit/core/tasks/task-review-impact.test.ts` | mới | +46 / -0 |
| `test/unit/core/tasks/task-review.test.ts` | sửa | +109 / -85 |
| `test/unit/core/tasks/task-store.test.ts` | sửa | +8 / -8 |
| `test/unit/core/tools/office-text.test.ts` | sửa | +5 / -0 |
| `test/unit/core/workflow/epic-order.test.ts` | sửa | +1 / -1 |
| `test/workflow/behavior-snapshot.golden.json` | sửa | +4 / -4 |
| `test/workflow/internal-workflow-save.test.ts` | sửa | +4 / -4 |
| `test/workflow/localized-time.test.ts` | sửa | +2 / -2 |

</details>
