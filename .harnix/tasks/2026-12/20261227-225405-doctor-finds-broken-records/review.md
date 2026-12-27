# doctor thấy hết dữ liệu hỏng và chỉ đúng chỗ sửa

**Kết luận:** Đã xong, đạt 6/6 tiêu chí, 5/5 check bắt buộc.

- **ID:** `20261227-225405-doctor-finds-broken-records` (full, completed/finishing)
- **Làm tiếp từ:** `20261227-225404-red-means-red`
- **Tạo:** 2026-12-27 22:54:05 +07:00
- **Cập nhật:** 2026-12-27 23:47:26 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Khi dữ liệu trong .harnix hỏng, người dùng biết đúng file nào, hỏng gì và làm gì tiếp

## Tiêu chí

- [x] `ac-1` (đạt): harnix doctor báo mức warning cho mỗi epic.json không đọc được, kể cả trong kho, kèm đường dẫn thật và lý do ngắn
  - Kiểm bằng: `chk-doctor`, `chk-gates`
- [x] `ac-2` (đạt): harnix doctor báo mức warning cho mỗi task có epicId không trỏ tới epic nào
  - Kiểm bằng: `chk-doctor`
- [x] `ac-3` (đạt): Khi id trong task.json khác tên thư mục, doctor nêu đúng việc đó, và mọi phát hiện về task đó dùng đường dẫn thư mục có thật
  - Kiểm bằng: `chk-doctor`
- [x] `ac-4` (đạt): harnix doctor báo mức warning cho task trong kho không đọc được, nên doctor không còn trả ok khi leftovers trả partial vì lý do này
  - Kiểm bằng: `chk-doctor`
- [x] `ac-5` (đạt): Lỗi config.yaml hỏng nêu số dòng và cách sửa; harnix epic và harnix leftovers từ chối với exit 2 như harnix status
  - Kiểm bằng: `chk-commands`, `chk-gates`
- [x] `ac-6` (đạt): harnix resume phân biệt task không tồn tại, task.json hỏng và id lệch, mỗi loại có gợi ý riêng
  - Kiểm bằng: `chk-commands`

## Check

- [x] `check-lint`: Lint của dự án phải xanh — đạt (2026-12-27 23:43:59 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0
- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-27 23:46:20 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0
- [x] `chk-doctor` — đạt (2026-12-27 23:42:49 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/doctor test/integration/commands/doctor.test.ts test/integration/scenarios/doctor-exit.test.ts`
  - Kết quả: exit 0
- [x] `chk-commands` — đạt (2026-12-27 23:43:11 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/config test/integration/commands`
  - Kết quả: exit 0
- [x] `chk-gates` — đạt (2026-12-27 23:43:22 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0

## Quyết định

- **trace-door**: Cửa hai chiều: chỉ thêm phát hiện và câu lỗi, không ghi dữ liệu
  - Vì sao: Một lần revert là trở lại như cũ; vẫn là Full vì doctor có mã mới và exit code đổi khi có cảnh báo

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 14 | +14 / -14 |
| `src/core/` | 11 | +347 / -187 |
| `test/unit/` | 6 | +277 / -127 |
| `./` | 3 | +8 / -2 |
| `test/integration/` | 3 | +61 / -6 |
| `docs/` | 2 | +2 / -1 |
| `src/` | 1 | +2 / -1 |
| `src/commands/` | 1 | +1 / -0 |

<details>
<summary>Từng file (41)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_PRD.md` | sửa | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +1 / -0 |
| `package.json` | sửa | +1 / -1 |
| `src/cli-workflow-commands.ts` | sửa | +2 / -1 |
| `src/commands/leftovers.ts` | sửa | +1 / -0 |
| `src/core/config/config.ts` | sửa | +9 / -2 |
| `src/core/doctor/archived-tasks.ts` | sửa | +23 / -16 |
| `src/core/doctor/finding-codes-project.ts` | sửa | +5 / -1 |
| `src/core/doctor/findings.ts` | sửa | +15 / -0 |
| `src/core/doctor/project-epics.ts` | mới | +54 / -0 |
| `src/core/doctor/project-journal.ts` | mới | +124 / -0 |
| `src/core/doctor/project-tasks.ts` | sửa | +41 / -133 |
| `src/core/doctor/score-checks.ts` | sửa | +5 / -1 |
| `src/core/doctor/task-preflight.ts` | sửa | +22 / -14 |
| `src/core/tasks/task-location.ts` | sửa | +10 / -11 |
| `src/core/tasks/task-resume.ts` | sửa | +39 / -9 |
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
| `test/integration/commands/doctor.test.ts` | sửa | +13 / -6 |
| `test/integration/commands/epic.test.ts` | sửa | +15 / -0 |
| `test/integration/commands/resume.test.ts` | sửa | +33 / -0 |
| `test/unit/core/config/config.test.ts` | sửa | +14 / -0 |
| `test/unit/core/doctor/archived-tasks.test.ts` | sửa | +10 / -4 |
| `test/unit/core/doctor/project-epics.test.ts` | mới | +72 / -0 |
| `test/unit/core/doctor/project-journal.test.ts` | mới | +145 / -0 |
| `test/unit/core/doctor/project-tasks.test.ts` | sửa | +30 / -122 |
| `test/unit/core/doctor/task-preflight.test.ts` | sửa | +6 / -1 |

</details>

## Phạm vi đã khai

`src/commands/epic.ts`, `src/commands/leftovers.ts`, `src/core/config/config.ts`, `src/core/doctor/**`, `src/core/tasks/task-resume.ts`
