# Sửa chỗ lỗi thời trong AGENTS.md và template agent

**Kết luận:** Đã xong, đạt 3/3 tiêu chí, 3/3 check bắt buộc.

- **ID:** `20261228-101641-refresh-agent-instructions` (lite, completed/finishing)
- **Tạo:** 2026-12-28 10:16:41 +07:00
- **Cập nhật:** 2026-12-28 10:29:47 +07:00

## Mục tiêu

AGENTS.md của repo và template cấp cho repo khác mô tả đúng hành vi hiện tại

## Tiêu chí

- [x] `ac-1` (đạt): Luật Docs bằng tiếng Anh, không còn chữ frozen, tính cả chỉ dẫn của project
  - Kiểm bằng: `chk-focused`
- [x] `ac-2` (đạt): Template, reference và tài liệu chỉ đúng thư mục task và epic theo tháng
  - Kiểm bằng: `chk-focused`
- [x] `ac-3` (đạt): AGENTS.md liệt kê đủ script và nói đúng công cụ nào ghi file
  - Kiểm bằng: `chk-gates`

## Check

- [x] `chk-focused` — đạt (2026-12-28 10:26:47 +07:00)
  - Lệnh: `pnpm exec vitest run test/workflow/activation-instructions.test.ts test/workflow/instruction-budget.test.ts --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `chk-gates` — đạt (2026-12-28 10:26:59 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0
- [x] `chk-suite` — đạt (2026-12-28 10:29:45 +07:00)
  - Lệnh: `pnpm test`
  - Kết quả: exit 0

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 15 | +16 / -16 |
| `./` | 4 | +13 / -4 |
| `src/templates/` | 3 | +3 / -3 |
| `docs/` | 2 | +2 / -2 |
| `test/workflow/` | 1 | +19 / -0 |

<details>
<summary>Từng file (25)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `AGENTS.md` | sửa | +5 / -2 |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_PRD.md` | sửa | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +1 / -1 |
| `package.json` | sửa | +1 / -1 |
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
| `src/skills/harnix-verify/references/task-state.md` | sửa | +2 / -2 |
| `src/templates/harnix/activation.ts` | sửa | +1 / -1 |
| `src/templates/harnix/agents.ts` | sửa | +1 / -1 |
| `src/templates/harnix/workflow.md` | sửa | +1 / -1 |
| `test/workflow/activation-instructions.test.ts` | sửa | +19 / -0 |

</details>
