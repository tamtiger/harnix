# Sửa harnix tool trên PowerShell và ma sát từ audit tuần

**Kết luận:** Đã xong, đạt 12/13 tiêu chí (1 được miễn), 12/12 check bắt buộc.

- **ID:** `20261229-113439-weekly-audit-friction-fixes` (full, completed/finishing)
- **Tạo:** 2026-12-29 11:34:39 +07:00
- **Cập nhật:** 2026-12-29 14:49:07 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Sửa lỗi và chức năng còn thiếu đã tái hiện được từ audit session 7 ngày (22 đến 29/12/2026)

## Tiêu chí

- [x] `ac-1` (đạt): harnix tool run-summary, with-server và prove-test chạy đúng lệnh con, kể cả cờ của lệnh con, khi shim PowerShell đã bỏ dấu --; find-polluter không đoán được ranh giới nên báo lỗi kèm cách gõ '--'
  - Kiểm bằng: `check-args`, `check-gates`
- [ ] `ac-2` (được miễn): Từ task thứ ba nối bằng --follow-up mà không có epic, --init in notice nêu ngưỡng 3 task liên quan và lệnh --init-epic hoặc --epic. Lý do: Người dùng yêu cầu bỏ ac-2: task cũ không gom vào epic được nên notice không có tác dụng
- [x] `ac-3` (đạt): harnix repo-map --workspace --refs <symbol> trả khai báo và tham chiếu của mọi project con, mỗi kết quả ghi project chứa nó; --refs không có --workspace giữ nguyên đầu ra
  - Kiểm bằng: `check-refs`, `check-gates`
- [x] `ac-4` (đạt): --init báo notice khi check suite vừa khai sẽ bị gate ready từ chối (inputs không phủ cả source và test, hoặc command không phải lệnh test của dự án); không chặn lệnh
  - Kiểm bằng: `check-gates`, `check-flags`
- [x] `ac-5` (đạt): harnix workflow --criterion <ids> --waive --reason <lý do> đánh dấu miễn tiêu chí mà không phải viết JSON; thiếu --reason thì bị từ chối
  - Kiểm bằng: `check-gates`, `check-flags`
- [x] `ac-6` (đạt): harnix workflow --tick trên task Lite không có plan.md thoát 0 kèm notice không có gì để tick; task Full thiếu plan.md vẫn báo lỗi
  - Kiểm bằng: `check-gates`, `check-flags`
- [x] `ac-7` (đạt): Chuyển lại ready/ready từ checkpoint replan không in lại notice Undo, Conditions, Premortem; lần ready đầu vẫn in
  - Kiểm bằng: `check-gates`, `check-flags`
- [x] `ac-8` (đạt): Script audit không đếm test đỏ của run-summary, finding của precommit hay doctor là lỗi lệnh Harnix; phong bì ok false có error vẫn được đếm
  - Kiểm bằng: `check-gates`, `check-audit`
- [x] `ac-9` (đạt): Gợi ý sửa input của gate ready và finish đưa ra lệnh chạy được (lặp --input cho từng glob) thay cho --input src/**+test/** không khớp file nào
  - Kiểm bằng: `check-hint`
- [x] `ac-10` (đạt): repo-map --cached trả invalid thì hint nói rõ cache do phiên bản extractor cũ tạo hay bị hỏng, kèm lệnh refresh
  - Kiểm bằng: `check-gates`, `check-repomap`
- [x] `ac-11` (đạt): repo-map --query không có kết quả thì hint nói repo-map chỉ index đường dẫn và tên symbol, không index chuỗi hay comment, nên dùng tìm chữ
  - Kiểm bằng: `check-gates`, `check-repomap`
- [x] `ac-12` (đạt): Lời nhắc PreToolUse và PostToolUse không đề xuất --refs cho từ khoá ngôn ngữ hay nhãn ghi chú viết hoa, ví dụ namespace, public, NOTE
  - Kiểm bằng: `check-gates`, `check-nudge`
- [x] `ac-13` (đạt): doctor gộp các global-managed-missing của một root không còn file nào thành một finding cho root đó, vẫn là warning và vẫn chỉ cách sửa
  - Kiểm bằng: `check-gates`, `check-doctor`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-29 14:48:57 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-args` — đạt (2026-12-29 14:31:01 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tools --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `check-refs` — đạt (2026-12-29 14:45:08 +07:00)
  - Lệnh: `pnpm exec vitest run test/integration/scenarios/repo-map-workspace.test.ts test/unit/cli-helpers.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 2 lần trước đó)_
- [x] `check-gates` — đạt (2026-12-29 14:45:45 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-lint` — đạt (2026-12-29 14:46:45 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-types` — đạt (2026-12-29 14:46:14 +07:00)
  - Lệnh: `pnpm run typecheck`
  - Kết quả: pnpm typecheck — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-flags`: Ca --init notice, --waive, --tick và notice ready — đạt (2026-12-29 14:45:25 +07:00)
  - Lệnh: `pnpm exec vitest run test/integration/commands/workflow-flags.test.ts test/integration/scenarios/workflow-friction.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-audit`: Bộ đếm lỗi của script audit — đạt (2026-12-29 14:45:05 +07:00)
  - Lệnh: `pnpm exec vitest run test/workflow/audit --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-hint` — đạt (2026-12-29 14:45:55 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/commands --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-repomap`: Hint của repo-map — đạt (2026-12-29 14:45:16 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/repo-map test/integration/scenarios/repo-map-hints.test.ts test/migration/repo-map-extractor-v2.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-nudge`: Lời nhắc tìm symbol — đạt (2026-12-29 14:46:06 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/commands --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-doctor`: Gộp finding global — đạt (2026-12-29 14:45:34 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/doctor --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_

Ghi nhận khác:

- 2026-12-29 13:22:00 +07:00: Task contract revised at persisted replan: Người dùng yêu cầu bỏ ac-2: task cũ không gom vào epic được nên notice không có tác dụng
- 2026-12-29 13:25:06 +07:00: Task contract revised at persisted replan: Người dùng yêu cầu đào tiếp lỗi trong audit và sửa hai chỗ khó chịu khi bỏ ac-2
- 2026-12-29 13:36:19 +07:00: Task contract revised at persisted replan: Lỗi tìm thấy khi đọc thêm session và đã tái hiện
- 2026-12-29 13:59:12 +07:00: Task contract revised at persisted replan: Người dùng yêu cầu tái hiện bốn mục mới nghe báo và đưa vào plan
- 2026-12-29 13:59:21 +07:00: Task contract revised at persisted replan: Bỏ từ bị gate coi là placeholder
- 2026-12-29 14:19:45 +07:00: Task contract revised at persisted replan: Test mới nằm ở workflow-friction.test.ts vì workflow-flags.test.ts đã quá 400 dòng
- 2026-12-29 14:30:43 +07:00: Task contract revised at persisted replan: Test mới chuyển sang test/integration/scenarios theo luật vị trí test
- 2026-12-29 14:30:43 +07:00: Task contract revised at persisted replan: Test hint của repo-map nằm ở integration/scenarios và migration

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 16 | +16 / -15 |
| `src/core/` | 15 | +184 / -35 |
| `src/commands/` | 8 | +65 / -11 |
| `test/unit/` | 8 | +135 / -5 |
| `docs/` | 4 | +8 / -2 |
| `test/integration/` | 4 | +247 / -3 |
| `./` | 3 | +39 / -33 |
| `src/` | 3 | +131 / -126 |
| `test/workflow/` | 3 | +22 / -2 |
| `scripts/audit/` | 1 | +4 / -1 |
| `src/templates/` | 1 | +1 / -1 |
| `test/migration/` | 1 | +3 / -2 |

<details>
<summary>Từng file (67)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +32 / -32 |
| `docs/AGENT_USAGE_AUDIT.md` | sửa | +1 / -1 |
| `docs/HARNIX_PRD.md` | sửa | +3 / -0 |
| `docs/HARNIX_WORKFLOW.md` | sửa | +2 / -0 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +2 / -1 |
| `package.json` | sửa | +1 / -1 |
| `scripts/audit/metrics/cli.mjs` | sửa | +4 / -1 |
| `src/cli-helpers.ts` | sửa | +1 / -120 |
| `src/cli-hints.ts` | sửa | +1 / -6 |
| `src/cli-repo-map-options.ts` | mới | +129 / -0 |
| `src/commands/pretool-hint.ts` | sửa | +10 / -1 |
| `src/commands/repo-map-internal.ts` | sửa | +20 / -1 |
| `src/commands/workflow-command.ts` | sửa | +1 / -0 |
| `src/commands/workflow-error-hints.ts` | sửa | +1 / -1 |
| `src/commands/workflow-flag-owners.ts` | sửa | +1 / -0 |
| `src/commands/workflow-flags.ts` | sửa | +23 / -4 |
| `src/commands/workflow-handlers.ts` | sửa | +6 / -4 |
| `src/commands/workflow-lifecycle-handlers.ts` | sửa | +3 / -0 |
| `src/core/doctor/global-inspect.ts` | sửa | +16 / -1 |
| `src/core/repo-map/compact.ts` | sửa | +11 / -2 |
| `src/core/repo-map/refs.ts` | sửa | +1 / -1 |
| `src/core/repo-map/service.ts` | sửa | +15 / -5 |
| `src/core/repo-map/workspace-refs.ts` | mới | +40 / -0 |
| `src/core/repo-map/workspace.ts` | sửa | +29 / -16 |
| `src/core/tools/args.ts` | sửa | +20 / -2 |
| `src/core/tools/find-polluter.ts` | sửa | +5 / -1 |
| `src/core/workflow/criterion.ts` | sửa | +18 / -0 |
| `src/core/workflow/index.ts` | sửa | +1 / -1 |
| `src/core/workflow/plan-sync.ts` | sửa | +15 / -1 |
| `src/core/workflow/reason-rules.ts` | sửa | +3 / -1 |
| `src/core/workflow/schema.ts` | sửa | +1 / -1 |
| `src/core/workflow/suite-gate.ts` | sửa | +6 / -2 |
| `src/core/workflow/transition.ts` | sửa | +3 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/references/multi-repo.md` | sửa | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/references/cookbook-commands.md` | sửa | +1 / -0 |

_(còn 17 file không liệt kê)_

</details>
