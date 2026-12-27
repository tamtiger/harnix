# Lệnh kiểm tra không báo ổn khi có lỗi hoặc chưa kiểm hết

**Kết luận:** Đã xong, đạt 6/6 tiêu chí, 5/5 check bắt buộc.

- **ID:** `20261227-225404-red-means-red` (full, completed/finishing)
- **Tạo:** 2026-12-27 22:54:04 +07:00
- **Cập nhật:** 2026-12-27 23:29:31 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Người dùng, agent và CI tin được exit code và chữ ok của Harnix

## Tiêu chí

- [x] `ac-1` (đạt): Khi có check bắt buộc đỏ, workflow --run-check, --run-checks và lệnh kết thúc gộp trả exit 1 và vẫn in JSON như cũ; check đỏ mà người dùng đã cho phép bằng baseline không làm exit 1
  - Kiểm bằng: `chk-exit`, `chk-gates`
- [x] `ac-2` (đạt): harnix tool precommit báo secret viết không có dấu nháy trong .env, YAML và lệnh export, trả exit 1, không in giá trị, và không báo nhầm dòng nào trên các file mã, test và tài liệu của repo này
  - Kiểm bằng: `chk-tools`
- [x] `ac-3` (đạt): harnix tool precommit báo gói lấy từ ngoài registry trong package-lock.json và yarn.lock như đang làm với pnpm-lock.yaml
  - Kiểm bằng: `chk-tools`
- [x] `ac-4` (đạt): run-summary tìm được dòng lỗi nằm ở đầu log dưới 4 MiB và nêu outputCut khi log dài hơn; text-check báo lỗi khi file không có hoặc là thư mục, và không trả ok khi có file văn bản không đọc được
  - Kiểm bằng: `chk-tools`, `chk-gates`
- [x] `ac-5` (đạt): Task Full có plan.md không còn mục checklist nào bị từ chối khi vào verifying và khi finish, kèm cách sửa
  - Kiểm bằng: `chk-exit`
- [x] `ac-6` (đạt): harnix status chỉ về bước lập kế hoạch khi task đang ở checkpoint replan, giống nextStage của preflight
  - Kiểm bằng: `chk-exit`

## Check

- [x] `check-lint`: Lint của dự án phải xanh — đạt (2026-12-27 23:27:10 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0 _(đã chạy 3 lần trước đó)_
- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-27 23:29:20 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 2 lần trước đó, 1 lần không đạt)_
- [x] `chk-exit` — đạt (2026-12-27 23:26:22 +07:00)
  - Lệnh: `pnpm exec vitest run test/integration/commands/workflow-batch.test.ts test/integration/scenarios/cli-real-process.test.ts test/unit/core/workflow test/unit/core/status.test.ts`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `chk-tools` — đạt (2026-12-27 23:05:14 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tools test/unit/utils`
  - Kết quả: exit 0
- [x] `chk-gates` — đạt (2026-12-27 23:25:01 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0 _(đã chạy 2 lần trước đó)_

## Rủi ro và việc còn nợ

- **r-exit-scripts** (medium): Script dựa vào exit 0 khi check đỏ sẽ dừng sớm. Dấu hiệu: lệnh dừng ngay sau --run-checks. Giảm thiểu: ghi rõ trong CHANGELOG. Dừng lại: một skill hoặc script của Harnix cần exit 0 để chạy tiếp.
- **r-secret-false-positive** (medium): Luật secret mới có thể báo nhầm ở repo khác. Dấu hiệu: báo nhầm trên repo này lớn hơn 0. Giảm thiểu: chỉ khớp cả dòng, giá trị có chữ số, có chú thích miễn trừ. Dừng lại: phải nới luật mới bắt được ba dạng đã nêu.

## Quyết định

- **trace-door**: Cửa hai chiều: đổi exit code và output, không đổi dữ liệu lưu
  - Vì sao: Một lần revert là trở lại như cũ; vẫn là Full vì đổi hợp đồng của lệnh

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 16 | +16 / -16 |
| `src/core/` | 11 | +125 / -55 |
| `test/unit/` | 9 | +193 / -1 |
| `docs/` | 4 | +7 / -7 |
| `./` | 3 | +8 / -2 |
| `src/commands/` | 2 | +20 / -2 |
| `src/utils/` | 2 | +17 / -4 |
| `test/integration/` | 2 | +18 / -0 |
| `src/templates/` | 1 | +1 / -1 |

<details>
<summary>Từng file (50)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_PRD.md` | sửa | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +2 / -2 |
| `docs/IMPLEMENTATION_PLAN.md` | sửa | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +2 / -2 |
| `package.json` | sửa | +1 / -1 |
| `src/commands/workflow-batch.ts` | sửa | +18 / -1 |
| `src/commands/workflow-command.ts` | sửa | +2 / -1 |
| `src/core/status.ts` | sửa | +1 / -1 |
| `src/core/tools/lockfile-sources.ts` | sửa | +35 / -0 |
| `src/core/tools/precommit-rules.ts` | sửa | +7 / -1 |
| `src/core/tools/precommit.ts` | sửa | +6 / -10 |
| `src/core/tools/run-summary.ts` | sửa | +6 / -3 |
| `src/core/tools/text-check.ts` | sửa | +18 / -6 |
| `src/core/workflow/finish.ts` | sửa | +3 / -0 |
| `src/core/workflow/index.ts` | sửa | +1 / -0 |
| `src/core/workflow/plan-checklist.ts` | mới | +32 / -0 |
| `src/core/workflow/run-checks.ts` | sửa | +7 / -1 |
| `src/core/workflow/transition.ts` | sửa | +9 / -33 |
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
| `src/skills/harnix-verify/references/cookbook-commands.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/references/evidence.md` | sửa | +1 / -1 |
| `src/templates/harnix/workflow.md` | sửa | +1 / -1 |
| `src/utils/check-runner.ts` | sửa | +6 / -2 |
| `src/utils/tool-process.ts` | sửa | +11 / -2 |
| `test/integration/commands/workflow-batch.test.ts` | sửa | +17 / -0 |
| `test/integration/scenarios/cli-real-process.test.ts` | sửa | +1 / -0 |
| `test/unit/core/status.test.ts` | sửa | +5 / -0 |
| `test/unit/core/tools/lockfile-sources.test.ts` | sửa | +31 / -1 |
| `test/unit/core/tools/precommit-rules.test.ts` | sửa | +31 / -0 |
| `test/unit/core/tools/precommit.test.ts` | sửa | +15 / -0 |
| `test/unit/core/tools/run-summary.test.ts` | sửa | +12 / -0 |
| `test/unit/core/tools/text-check.test.ts` | sửa | +16 / -0 |
| `test/unit/core/workflow/index.test.ts` | sửa | +1 / -0 |
| `test/unit/core/workflow/plan-checklist.test.ts` | mới | +55 / -0 |
| `test/unit/core/workflow/run-checks.test.ts` | sửa | +27 / -0 |

</details>

## Phạm vi đã khai

`src/commands/workflow-*.ts`, `src/core/status.ts`, `src/core/tools/**`, `src/core/workflow/**`, `src/utils/check-runner.ts`, `src/utils/tool-process.ts`
