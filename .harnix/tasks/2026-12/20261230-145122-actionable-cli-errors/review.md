# Gợi ý lỗi CLI và khai cwd, command cho từng member

**Kết luận:** Đã xong, đạt 7/7 tiêu chí, 5/5 check bắt buộc.

- **ID:** `20261230-145122-actionable-cli-errors` (full, completed/finishing)
- **Epic:** `20261230-145121-cut-agent-errors-and-noise`
- **Tạo:** 2026-12-30 14:51:22 +07:00
- **Cập nhật:** 2026-12-30 15:52:19 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Khi gõ sai lệnh, agent thấy ngay lệnh đúng trong lỗi và sửa được ở lượt kế tiếp.

## Tiêu chí

- [x] `ac-1` (met): Cờ lạ của harnix tool run-summary đứng trước dấu -- cho lỗi kèm gợi ý đặt cờ đó sau --.
  - Kiểm bằng: `chk-tool`
- [x] `ac-2` (met): Cờ không tồn tại của harnix workflow cho lỗi kèm tên cờ gần giống nhất, nếu có.
  - Kiểm bằng: `chk-hints`
- [x] `ac-3` (met): Glob --input chứa dấu + mà không khớp file nào cho lỗi nêu cách lặp --input; đường dẫn có dấu + khớp file vẫn được chấp nhận.
  - Kiểm bằng: `chk-hints`
- [x] `ac-4` (met): Lỗi --add-criterion thiếu check liệt kê id các check đang có của task.
  - Kiểm bằng: `chk-hints`
- [x] `ac-5` (met): harnix repo-map --refs nhận chuỗi dạng file:symbol cho lỗi kèm lệnh --refs symbol --path file đã điền sẵn.
  - Kiểm bằng: `chk-refs`
- [x] `ac-6` (met): Lỗi của --init-epic đưa lệnh mẫu --init-epic, không phải --init.
  - Kiểm bằng: `chk-epic`
- [x] `ac-7` (met): --member của --init-epic nhận cwd và command riêng, được ghi vào required check của đúng member đó; cú pháp title|slug cũ không đổi kết quả.
  - Kiểm bằng: `chk-epic`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — pass (2026-12-30 15:52:14 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 2 lần trước đó, 2 lần fail)_
- [x] `chk-tool`: Gợi ý của parser tool — pass (2026-12-30 15:41:35 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/tools/args.test.ts --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `chk-hints`: Gợi ý lỗi của CLI và workflow — pass (2026-12-30 15:50:02 +07:00)
  - Lệnh: `pnpm vitest run test/unit/cli-hints.test.ts test/unit/core/workflow test/unit/core/verification test/workflow/cli-contract.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `chk-refs`: Gợi ý của repo-map --refs — pass (2026-12-30 15:45:20 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/repo-map/refs.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-epic`: Tạo epic từ cờ — pass (2026-12-30 15:49:20 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/workflow/init-epic.test.ts test/unit/core/workflow/init-task.test.ts test/workflow/cli-contract.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 15 | +16 / -16 |
| `src/core/` | 8 | +75 / -19 |
| `test/unit/` | 6 | +84 / -2 |
| `./` | 3 | +8 / -2 |
| `docs/` | 2 | +2 / -2 |
| `src/` | 1 | +8 / -0 |
| `src/commands/` | 1 | +1 / -1 |
| `src/templates/` | 1 | +1 / -1 |
| `test/workflow/` | 1 | +1 / -1 |

<details>
<summary>Từng file (38)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-hints.ts` | modified | +8 / -0 |
| `src/commands/workflow-command.ts` | modified | +1 / -1 |
| `src/core/repo-map/refs.ts` | modified | +4 / -0 |
| `src/core/tools/args.ts` | modified | +8 / -1 |
| `src/core/verification/input-hint.ts` | modified | +6 / -0 |
| `src/core/workflow/criterion-checks.ts` | modified | +4 / -2 |
| `src/core/workflow/init-epic.ts` | modified | +29 / -6 |
| `src/core/workflow/init-task.ts` | modified | +16 / -8 |
| `src/core/workflow/plan-edit.ts` | modified | +7 / -1 |
| `src/core/workflow/schema.ts` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/epic.md` | modified | +2 / -2 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/unit/cli-hints.test.ts` | modified | +12 / -0 |
| `test/unit/core/repo-map/refs.test.ts` | modified | +9 / -1 |
| `test/unit/core/tools/args.test.ts` | modified | +12 / -0 |
| `test/unit/core/verification/input-hint.test.ts` | modified | +9 / -0 |
| `test/unit/core/workflow/criterion-checks.test.ts` | modified | +6 / -0 |
| `test/unit/core/workflow/init-epic.test.ts` | modified | +36 / -1 |
| `test/workflow/behavior-snapshot.golden.json` | modified | +1 / -1 |

</details>
