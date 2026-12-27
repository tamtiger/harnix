# Năm cải tiến nhỏ từ khảo sát tool tương tự và lý luận harness

**Kết luận:** Đã xong, đạt 7/7 tiêu chí, 10/10 check bắt buộc.

- **ID:** `20261228-002336-survey-small-improvements` (full, completed/finishing)
- **Tạo:** 2026-12-28 00:23:36 +07:00
- **Cập nhật:** 2026-12-28 01:45:48 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Thêm góp ý trên ảnh giao diện, cho biết hook chạy lần cuối, đưa lời dặn của người dùng tới subagent, gỡ vòng luẩn quẩn tiêu chí và check, bớt một reference bắt buộc

## Ngoài phạm vi

- Hook tự cắt output, vòng lặp tự chạy, hook chặn lệnh, proxy trang web
- Đổi luật giao việc cho subagent, rút gọn hay sắp xếp lại AGENTS.md hoặc khối luật toàn cục khi người dùng chưa quyết định
- Đổi schema TaskRecord

## Tiêu chí

- [x] `ac-1` (đạt): review-page --image nhúng ảnh vào trang; bấm lên ảnh để ghim góp ý, sao chép ra tên ảnh, số ghim, vị trí phần trăm và lời góp ý
  - Kiểm bằng: `chk-image`, `chk-exercise`
- [x] `ac-2` (đạt): Ảnh ngoài dự án (kể cả qua symlink), sai định dạng, quá 6 ảnh hoặc quá 3 MiB bị từ chối với exit 2 và không ghi trang; trang không gọi mạng và nói rõ chữ trong ảnh không được che
  - Kiểm bằng: `chk-image`
- [x] `ac-3` (đạt): harnix doctor trả trường hooks với lần chạy cuối (hoặc null) của hook trên bốn nền tảng có hook; null không đổi exit code; lỗi ghi không làm hook hỏng
  - Kiểm bằng: `chk-hook-seen`
- [x] `ac-4` (đạt): Mẫu prompt cho subagent, ở hook và ở reference delegation, có cùng một dòng yêu cầu chép nguyên văn giới hạn và điều cấm của người dùng
  - Kiểm bằng: `chk-gates`, `chk-subagent`
- [x] `ac-5` (đạt): workflow --add-criterion với --with-check tạo tiêu chí và check trong một lần lưu, sai một phần thì không lưu gì; hai gợi ý lỗi liên quan nêu lệnh chạy được
  - Kiểm bằng: `chk-criterion`
- [x] `ac-6` (đạt): Checklist in ở cổng ready của task Full chứa ba câu hỏi rủi ro, và lần chuyển ready thành công với --reviewed cũng in ba câu đó thành notice; harnix-plan không còn bắt nạp pre-ready-risk
  - Kiểm bằng: `chk-gates`, `chk-risk`
- [x] `ac-7` (đạt): Không vượt trần token, không đổi schema TaskRecord, tài liệu đồng bộ, lint và toàn bộ test xanh
  - Kiểm bằng: `chk-gates`

## Check

- [x] `chk-criterion`: Lệnh gộp tiêu chí và check, tính nguyên tử, gợi ý lỗi chạy được — đạt (2026-12-28 00:47:36 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/workflow/plan-edit.test.ts test/unit/commands/workflow-handlers.test.ts test/workflow/cli-contract.test.ts`
  - Kết quả: exit 0
- [x] `chk-gates`: Test hợp đồng nhanh: trần token, tài liệu, bề mặt CLI — đạt (2026-12-28 01:05:46 +07:00)
  - Lệnh: `pnpm test:gates`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `chk-hook-seen`: Ghi mốc hook và trường hooks của doctor, gồm các nhánh lỗi — đạt (2026-12-28 00:48:18 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/commands/internal-context.test.ts test/unit/core/context test/unit/core/doctor test/integration/commands/doctor.test.ts`
  - Kết quả: exit 0
- [x] `chk-image`: Nhúng ảnh, ghim, sao chép và mọi ca bị từ chối — đạt (2026-12-28 00:48:35 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tools/review-page.test.ts test/unit/core/tools/page test/integration/commands/tool.test.ts`
  - Kết quả: exit 0
- [x] `chk-lint`: Prettier và ESLint — đạt (2026-12-28 01:06:42 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0 _(đã chạy 2 lần trước đó, 1 lần không đạt)_
- [x] `chk-risk`: Checklist cổng ready có ba câu hỏi rủi ro, bỏ MUST pre-ready-risk — đạt (2026-12-28 00:48:49 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/workflow/ready-review.test.ts test/workflow/must-load-triggers.test.ts test/workflow/reasoning-references.test.ts test/unit/core/workflow/ready.test.ts test/unit/commands/workflow-handlers.test.ts`
  - Kết quả: pnpm exec vitest run test/unit/core/workflow/ready-review.test.ts test/workflow/must-load-triggers.test.ts test/workflow/reasoning-references.test.ts test/unit/core/workflow/ready.test.ts test/unit... — exit 0
- [x] `chk-subagent`: Mẫu prompt subagent giống nhau ở hook và reference, có dòng lời dặn — đạt (2026-12-28 00:48:52 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/workflow/delegation-hint.test.ts test/unit/commands/pretool-hint.test.ts`
  - Kết quả: exit 0
- [x] `chk-suite`: Toàn bộ test của dự án — đạt (2026-12-28 01:45:41 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 4 lần trước đó, 3 lần không đạt)_
- [x] `chk-typecheck`: Kiểm kiểu — đạt (2026-12-28 01:25:53 +07:00)
  - Lệnh: `pnpm run typecheck`
  - Kết quả: pnpm typecheck — exit 0
- [x] `chk-exercise`: exercise: ghim và sao chép góp ý trên ảnh trong Chrome thật bằng bản đã build — đạt (2026-12-28 00:52:20 +07:00)
  - Lệnh: `node scripts/exercise-review-image.mjs`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_

Ghi nhận khác:

- 2026-12-28 00:24:35 +07:00: Task contract revised at persisted replan: Sửa glob khai sai: mỗi cờ --input chỉ nhận một mẫu
- 2026-12-28 00:25:55 +07:00: Task contract revised at persisted replan: Sửa plan trước khi duyệt: ba câu hỏi rủi ro phải hiện cả khi dùng --reviewed, và ranh giới AGENTS.md mâu thuẫn luật đồng bộ

## Rủi ro và việc còn nợ

- **image-secrets** (medium): Ảnh chụp có thể chứa dữ liệu nhạy cảm mà bộ che chữ không thấy. Dấu hiệu sớm: ảnh chụp trang có dữ liệu thật. Giảm: trang chỉ nằm trong .harnix/tmp, không gọi mạng, có cảnh báo. Điểm dừng: có nhu cầu gửi trang ra ngoài máy.
- **review-page-adoption** (low): review-page mới ra ngày 27/12 nên chưa rõ người dùng có quen góp ý trên trang. Dấu hiệu sớm: không lần dùng nào sau 30 ngày. Điểm dừng: 60 ngày không ai dùng thì gỡ cờ --image.
- **doctor-field** (low): Trường hooks mới trong JSON của doctor có thể làm hỏng nơi so khớp nguyên văn. Dấu hiệu sớm: test hợp đồng hoặc smoke đỏ. Điểm dừng: có nơi ngoài repo phụ thuộc, khi đó hỏi người dùng.

## Quyết định

- **one-task**: Gộp cả năm việc vào một task Full, mỗi việc một slice gỡ riêng được
  - Vì sao: Cùng gốc khảo sát, đều nhỏ và độc lập; người dùng bỏ việc nào thì chỉ bỏ slice đó
- **reject-output-hook**: Không làm hook tự cắt output
  - Vì sao: Phần vượt 8.000 ký tự chỉ là trần 2,6% context theo số đo 30 ngày
- **trace-door**: Hai chiều: mỗi slice gỡ bằng một lần revert
  - Vì sao: Chỉ thêm cờ, thêm trường JSON và một file tạm được git-ignore; không chuyển dữ liệu
- **drop-risk-must**: Đổi test đang bắt nạp pre-ready-risk và bỏ bộ đếm của nó trong script audit
  - Vì sao: Hành vi đổi có chủ ý: cổng ready tự hỏi ba câu rủi ro; không gỡ kiểm chứng nào khác

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/core/` | 17 | +437 / -105 |
| `src/skills/` | 16 | +19 / -18 |
| `test/unit/` | 14 | +434 / -17 |
| `docs/` | 7 | +73 / -11 |
| `src/commands/` | 6 | +19 / -8 |
| `test/workflow/` | 5 | +12 / -6 |
| `./` | 4 | +23 / -16 |
| `scripts/audit/` | 2 | +1 / -6 |
| `docs/prompts/` | 1 | +123 / -0 |
| `scripts/` | 1 | +149 / -0 |
| `src/templates/` | 1 | +1 / -1 |
| `src/tools-scripts/` | 1 | +10 / -1 |
| `test/integration/` | 1 | +1 / -1 |

<details>
<summary>Từng file (76)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `AGENTS.md` | sửa | +1 / -1 |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +15 / -14 |
| `docs/HARNESS_FEATURE_PROVENANCE.json` | sửa | +39 / -1 |
| `docs/HARNESS_RESEARCH.md` | sửa | +9 / -0 |
| `docs/HARNIX_PRD.md` | sửa | +4 / -4 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +2 / -2 |
| `docs/IMPLEMENTATION_PLAN.md` | sửa | +5 / -3 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +4 / -1 |
| `docs/UPSTREAM_MAPPING.md` | sửa | +10 / -0 |
| `docs/prompts/ecosystem-and-harness-theory-update.md` | mới | +123 / -0 |
| `package.json` | sửa | +1 / -1 |
| `scripts/audit/metrics/correlate.mjs` | sửa | +1 / -1 |
| `scripts/audit/metrics/skills.mjs` | sửa | +0 / -5 |
| `scripts/exercise-review-image.mjs` | mới | +149 / -0 |
| `src/commands/internal-context.ts` | sửa | +3 / -0 |
| `src/commands/workflow-command.ts` | sửa | +1 / -1 |
| `src/commands/workflow-flag-owners.ts` | sửa | +1 / -1 |
| `src/commands/workflow-flags.ts` | sửa | +10 / -4 |
| `src/commands/workflow-handlers.ts` | sửa | +2 / -0 |
| `src/commands/workflow-lifecycle-handlers.ts` | sửa | +2 / -2 |
| `src/core/context/hook-seen.ts` | mới | +60 / -0 |
| `src/core/doctor/doctor.ts` | sửa | +9 / -0 |
| `src/core/tasks/task-validate-contracts.ts` | sửa | +1 / -1 |
| `src/core/tools/compare-page.ts` | sửa | +14 / -38 |
| `src/core/tools/page/client.ts` | sửa | +102 / -12 |
| `src/core/tools/page/images.ts` | mới | +91 / -0 |
| `src/core/tools/page/shell.ts` | sửa | +9 / -2 |
| `src/core/tools/review-page.ts` | sửa | +66 / -24 |
| `src/core/tools/situations.ts` | sửa | +1 / -0 |
| `src/core/workflow/criterion-checks.ts` | mới | +29 / -0 |
| `src/core/workflow/delegation-hint.ts` | sửa | +4 / -2 |
| `src/core/workflow/init-spec.ts` | sửa | +20 / -1 |
| `src/core/workflow/init-task.ts` | sửa | +1 / -15 |
| `src/core/workflow/plan-edit.ts` | sửa | +13 / -6 |
| `src/core/workflow/ready-review.ts` | sửa | +12 / -1 |
| `src/core/workflow/schema.ts` | sửa | +1 / -1 |
| `src/core/workflow/transition.ts` | sửa | +4 / -2 |
| `src/skills/harnix-arch-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | sửa | +2 / -2 |
| `src/skills/harnix-plan/references/delegation.md` | sửa | +3 / -2 |
| `src/skills/harnix-research/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | sửa | +1 / -1 |

_(còn 26 file không liệt kê)_

</details>

## Phạm vi đã khai

`.harnix/workflow.md`, `AGENTS.md`, `CHANGELOG.md`, `README.md`, `docs/**`, `package.json`, `scripts/**`, `src/commands/**`, `src/core/context/**`, `src/core/doctor/**`, `src/core/tasks/task-validate-contracts.ts`, `src/core/tools/**`, `src/core/workflow/**`, `src/skills/harnix-plan/**`, `src/templates/**`, `test/**`, `.harnix/spec/guides/common.md`, `.harnix/spec/guides/languages/typescript.md`
