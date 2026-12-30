# harnix tool office-text đọc được PDF

**Kết luận:** Đã xong, đạt 3/3 tiêu chí, 2/2 check bắt buộc.

- **ID:** `20261230-152026-office-text-pdf` (full, completed/finishing)
- **Epic:** `20261230-145121-cut-agent-errors-and-noise`
- **Tạo:** 2026-12-30 15:20:26 +07:00
- **Cập nhật:** 2026-12-30 16:20:55 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Agent không tự mở được PDF, ví dụ Kiro CLI, vẫn lấy được chữ bằng một lệnh harnix.

## Tiêu chí

- [x] `ac-1` (met): harnix tool office-text <file.pdf> trả chữ của từng trang, giữ đúng dấu tiếng Việt.
  - Kiểm bằng: `chk-pdf`
- [x] `ac-2` (met): PDF chỉ có ảnh quét, PDF có mật khẩu và file hỏng cho kết quả nêu rõ lý do, không trả chữ rỗng như thể đọc thành công.
  - Kiểm bằng: `chk-pdf`
- [x] `ac-3` (met): harnix tool office-text có tuỳ chọn dựng các trang PDF được chọn thành ảnh PNG dưới .harnix/tmp và in đường dẫn tương đối.
  - Kiểm bằng: `chk-pdf`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — pass (2026-12-30 16:20:53 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0
- [x] `chk-pdf` — pass (2026-12-30 16:18:29 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/tools --coverage.enabled=false`
  - Kết quả: exit 0

## Quyết định

- **pdf-mupdf**: Dùng mupdf 1.28.6 cho cả lấy chữ PDF và dựng trang thành ảnh PNG trong harnix tool office-text.
  - Vì sao: Người dùng chốt ngày 30/12/2026. Thử một PDF tiếng Việt 12 trang trên Windows: lấy chữ 66 ms, khớp 2717/2717 từ với pdftotext; dựng trang 3 52 ms, hiển thị đúng. Một gói khoảng 14 MB, AGPL-3.0-or-later cùng giấy phép Harnix, không cần Poppler.

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 15 | +15 / -15 |
| `./` | 5 | +23 / -20 |
| `src/core/` | 4 | +126 / -14 |
| `docs/` | 3 | +3 / -2 |
| `test/unit/` | 2 | +74 / -3 |
| `src/templates/` | 1 | +1 / -1 |
| `test/support/` | 1 | +36 / -0 |

<details>
<summary>Từng file (31)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +5 / -11 |
| `README.md` | modified | +7 / -7 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `package.json` | modified | +2 / -1 |
| `pnpm-lock.yaml` | modified | +8 / -0 |
| `src/core/context/effective-context.ts` | modified | +1 / -1 |
| `src/core/tools/office-pdf.ts` | added | +100 / -0 |
| `src/core/tools/office-text.ts` | modified | +23 / -11 |
| `src/core/tools/situations.ts` | modified | +2 / -2 |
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
| `src/skills/harnix-verify/references/tools.md` | modified | +1 / -1 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `test/support/pdf-builder.ts` | added | +36 / -0 |
| `test/unit/core/tools/office-pdf.test.ts` | added | +72 / -0 |
| `test/unit/core/tools/office-text.test.ts` | modified | +2 / -3 |

</details>
