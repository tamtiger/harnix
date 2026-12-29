# Trang epic dễ đọc và quy tắc viết tiếng Việt tự nhiên cho task

**Kết luận:** Đã xong, đạt 3/3 tiêu chí, 3/3 check bắt buộc.

- **ID:** `20261229-202058-readable-epic-pages-and-wording` (lite, completed/finishing)
- **Tạo:** 2026-12-29 20:20:58 +07:00
- **Cập nhật:** 2026-12-29 20:38:53 +07:00

## Mục tiêu

Người dùng đọc epic.md và tiêu chí task hiểu ngay: thấy tên task thay vì chỉ ID, không bị ngợp bởi tiêu chí đã xong, và chữ không bị dịch sát từng từ

## Tiêu chí

- [x] `ac-1` (đạt): epic.md hiện tên từng task trong bảng và dòng tiến độ, cột chế độ ghi Full hoặc Lite, và chỉ liệt kê tiêu chí của task chưa xong
  - Kiểm bằng: `chk-focused`
- [x] `ac-2` (đạt): workflow --init-epic thiếu --goal in notice rằng mục tiêu đang chép từ tiêu đề; lệnh vẫn thành công
  - Kiểm bằng: `chk-focused`
- [x] `ac-3` (đạt): Skill harnix-plan có quy tắc viết: tiếng Việt tự nhiên, giữ thuật ngữ kỹ thuật quen dùng bằng tiếng Anh, mỗi tiêu chí một kết quả quan sát được, không dùng nhãn riêng; không tăng trần token
  - Kiểm bằng: `chk-gates`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-29 20:38:38 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0
- [x] `chk-focused` — đạt (2026-12-29 20:32:43 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/epics test/unit/core/workflow test/workflow/internal-workflow-save.test.ts --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `chk-gates` — đạt (2026-12-29 20:33:15 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 15 | +15 / -14 |
| `./` | 3 | +8 / -2 |
| `src/core/` | 2 | +21 / -5 |
| `test/unit/` | 2 | +50 / -9 |
| `docs/` | 1 | +1 / -1 |
| `test/workflow/` | 1 | +1 / -1 |

<details>
<summary>Từng file (24)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +1 / -1 |
| `package.json` | sửa | +1 / -1 |
| `src/core/epics/epic.ts` | sửa | +17 / -5 |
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
| `test/unit/core/epics/epic.test.ts` | sửa | +23 / -8 |
| `test/unit/core/workflow/init-epic.test.ts` | sửa | +27 / -1 |
| `test/workflow/behavior-snapshot.golden.json` | sửa | +1 / -1 |

</details>
