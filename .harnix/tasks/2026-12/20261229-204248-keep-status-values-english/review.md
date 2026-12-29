# Giữ nguyên giá trị status tiếng Anh trong epic.md và review.md

**Kết luận:** Đã xong, đạt 1/1 tiêu chí, 2/2 check bắt buộc.

- **ID:** `20261229-204248-keep-status-values-english` (lite, completed/finishing)
- **Tạo:** 2026-12-29 20:42:48 +07:00
- **Cập nhật:** 2026-12-29 20:55:42 +07:00

## Mục tiêu

Đọc trang epic và trang review thấy status đúng như Harnix lưu, không phải bản dịch

## Tiêu chí

- [x] `ac-1` (đạt): epic.md và review.md hiện status của task, tiêu chí, check và file bằng tiếng Anh; tiêu đề và câu mô tả vẫn tiếng Việt
  - Kiểm bằng: `chk-pages`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-29 20:55:34 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0
- [x] `chk-pages` — đạt (2026-12-29 20:49:53 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/epics test/unit/core/tasks test/workflow --coverage.enabled=false`
  - Kết quả: exit 0

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 15 | +15 / -14 |
| `test/unit/` | 5 | +67 / -26 |
| `src/core/` | 4 | +27 / -32 |
| `./` | 3 | +14 / -2 |
| `test/workflow/` | 2 | +7 / -7 |
| `docs/` | 1 | +1 / -1 |
| `test/integration/` | 1 | +3 / -3 |

<details>
<summary>Từng file (31)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +12 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +1 / -1 |
| `package.json` | sửa | +1 / -1 |
| `src/core/epics/epic.ts` | sửa | +18 / -16 |
| `src/core/tasks/task-review-impact.ts` | sửa | +1 / -3 |
| `src/core/tasks/task-review.ts` | sửa | +4 / -13 |
| `src/core/workflow/init-epic.ts` | sửa | +4 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | sửa | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | sửa | +1 / -1 |
| `test/integration/scenarios/review-code-impact.test.ts` | sửa | +3 / -3 |
| `test/unit/core/epics/epic.test.ts` | sửa | +23 / -8 |
| `test/unit/core/tasks/task-review-impact.test.ts` | sửa | +3 / -3 |
| `test/unit/core/tasks/task-review.test.ts` | sửa | +10 / -10 |
| `test/unit/core/tasks/task-store.test.ts` | sửa | +4 / -4 |
| `test/unit/core/workflow/init-epic.test.ts` | sửa | +27 / -1 |
| `test/workflow/behavior-snapshot.golden.json` | sửa | +4 / -4 |
| `test/workflow/internal-workflow-save.test.ts` | sửa | +3 / -3 |

</details>
