# Đo session đúng và bớt nhiễu context

**Kết luận:** Đã xong, đạt 5/5 tiêu chí, 6/6 check bắt buộc.

- **ID:** `20261230-145123-accurate-session-metrics` (full, completed/finishing)
- **Epic:** `20261230-145121-cut-agent-errors-and-noise`
- **Tạo:** 2026-12-30 14:51:23 +07:00
- **Cập nhật:** 2026-12-30 16:00:03 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Số đo session phản ánh đúng việc nạp skill và lỗi harnix, context tự chèn bớt nội dung không liên quan.

## Tiêu chí

- [x] `ac-1` (met): session-report có trường mới đếm lệnh harnix skill <name> --raw chạy qua shell trên mỗi nền tảng đọc được; skillLoads giữ nguyên nghĩa.
  - Kiểm bằng: `chk-report`
- [x] `ac-2` (met): session-report có trường mới đếm riêng lỗi của lệnh harnix; toolErrors giữ nguyên nghĩa.
  - Kiểm bằng: `chk-report`
- [x] `ac-3` (met): Khi task đang planning có relevantPaths, learning candidate không chung vùng đường dẫn nào không được chèn; task chưa có relevantPaths giữ hành vi cũ.
  - Kiểm bằng: `chk-learning`
- [x] `ac-4` (met): Advisory của --init-epic không nêu epic chưa bắt đầu đã quá 30 ngày.
  - Kiểm bằng: `chk-epic-advice`
- [x] `ac-5` (met): docs/AGENT_USAGE_AUDIT.md có sổ liệt kê vấn đề đã sửa (kèm phiên bản), đã hoãn, đã bác, và quy trình audit sau chỉ đọc session từ mốc đợt trước, gồm cả repo khác, đối chiếu với sổ.
  - Kiểm bằng: `chk-ledger`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — pass (2026-12-30 15:59:27 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0
- [x] `chk-report`: Số đếm session-report — pass (2026-12-30 15:56:59 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/tools/session-report.test.ts test/unit/core/tools/session --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `chk-learning`: Chọn learning candidate — pass (2026-12-30 15:57:02 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/journal --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `chk-epic-advice`: Lọc advisory epic cũ — pass (2026-12-30 15:57:04 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/workflow/epic-init-advisory.test.ts --coverage.enabled=false`
  - Kết quả: exit 0
- [x] `check-static`: Lint và format sạch — pass (2026-12-30 15:59:59 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0
- [x] `chk-ledger` — pass (2026-12-30 15:57:06 +07:00)
  - Lệnh: `pnpm vitest run test/workflow/audit-ledger.test.ts --coverage.enabled=false`
  - Kết quả: exit 0

Ghi nhận khác:

- 2026-12-30 15:56:35 +07:00: Task contract revised at persisted replan: test/unit phải phản chiếu src, nên test của sổ nằm ở test/workflow

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 14 | +14 / -14 |
| `src/core/` | 11 | +164 / -24 |
| `test/unit/` | 8 | +107 / -5 |
| `./` | 3 | +14 / -8 |
| `docs/` | 2 | +31 / -1 |
| `test/workflow/` | 1 | +15 / -0 |

<details>
<summary>Từng file (39)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +7 / -7 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +30 / -0 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/journal/learning-summary.ts` | modified | +15 / -6 |
| `src/core/tools/session-report.ts` | modified | +1 / -1 |
| `src/core/tools/session/antigravity.ts` | modified | +29 / -3 |
| `src/core/tools/session/claude.ts` | modified | +12 / -3 |
| `src/core/tools/session/codex.ts` | modified | +17 / -1 |
| `src/core/tools/session/harnix-command.ts` | added | +42 / -0 |
| `src/core/tools/session/kiro.ts` | modified | +11 / -3 |
| `src/core/tools/session/opencode.ts` | modified | +18 / -3 |
| `src/core/tools/session/types.ts` | modified | +6 / -0 |
| `src/core/workflow/epic-init-advisory.ts` | modified | +12 / -3 |
| `src/core/workflow/init-epic.ts` | modified | +1 / -1 |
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
| `test/unit/core/journal/learning-summary.test.ts` | modified | +2 / -2 |
| `test/unit/core/tools/session/antigravity.test.ts` | modified | +20 / -0 |
| `test/unit/core/tools/session/claude.test.ts` | modified | +19 / -0 |
| `test/unit/core/tools/session/codex.test.ts` | modified | +2 / -0 |
| `test/unit/core/tools/session/harnix-command.test.ts` | added | +19 / -0 |
| `test/unit/core/tools/session/kiro.test.ts` | modified | +28 / -1 |
| `test/unit/core/tools/session/types.test.ts` | modified | +2 / -0 |
| `test/unit/core/workflow/epic-init-advisory.test.ts` | modified | +15 / -2 |
| `test/workflow/audit-ledger.test.ts` | added | +15 / -0 |

</details>
