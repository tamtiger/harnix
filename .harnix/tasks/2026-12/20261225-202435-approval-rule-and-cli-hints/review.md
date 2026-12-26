# Agent dừng chờ duyệt khi đổi dữ liệu lưu và lỗi CLI chỉ được đường đi tiếp

- **ID:** 20261225-202435-approval-rule-and-cli-hints
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-25 20:24:35 +07:00
- **Updated:** 2026-12-26 09:57:16 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 2 | r-rule-generalize: medium, r-over-strict: medium |

## Goal

Agent trên mọi nền tảng xếp đúng loại thay đổi dữ liệu lưu và dừng chờ người dùng duyệt; các lỗi CLI gặp trong lần chạy thật 2026-12-25 chỉ ra lệnh đúng hoặc vẫn làm được việc

## Relevant paths

- `AGENTS.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/cli-hints.ts`
- `src/commands/status-mode.ts`
- `src/core/tools/precommit.ts`
- `src/templates/harnix/activation.ts`
- `src/templates/harnix/workflow.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +3 / -3 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-hints.ts` | modified | +10 / -3 |
| `src/commands/status-mode.ts` | modified | +20 / -1 |
| `src/core/tools/precommit.ts` | modified | +10 / -10 |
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
| `src/templates/harnix/activation.ts` | modified | +3 / -3 |
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/unit/cli-hints.test.ts` | modified | +13 / -0 |
| `test/unit/commands/status-mode.test.ts` | modified | +26 / -0 |
| `test/unit/core/tools/precommit.test.ts` | modified | +40 / -2 |
| `test/workflow/activation-instructions.test.ts` | modified | +13 / -0 |
| `test/workflow/persistence-guidance.test.ts` | modified | +8 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Luật Route trên mọi bề mặt luôn nạp nói rõ: đổi định dạng của giá trị ghi ra file hoặc database (ngày, mã, đơn vị) là đổi dữ liệu lưu, luôn Full
- [x] `ac-2` (met): Luật Route nói rõ: duyệt là một tin nhắn sau đó của người dùng về bản kế hoạch; yêu cầu ban đầu và phiên không tương tác không phải là duyệt
- [x] `ac-3` (met): Luật Route nói rõ: hợp đồng công khai là thứ người ngoài repository dùng, không phải mọi hàm được export
- [x] `ac-4` (met): Khối luôn nạp vẫn nằm trong trần 1540 token hiện có và giữ đủ các luật đang được test khóa
- [x] `ac-5` (met): Khi gộp các cờ harnix status không đi cùng nhau, lỗi có hint là một lệnh chạy được; workflow --criteria hoặc --summary thiếu giá trị thì hint chỉ sang lệnh harnix status tương ứng
- [x] `ac-6` (met): harnix tool precommit với danh sách file stage vượt 64 KiB vẫn quét tối đa 500 file, báo rõ còn file chưa đọc và trả ok false
- [x] `ac-7` (met): Dòng --replace-check trong workflow.md ghi rõ chỉ dùng khi người dùng cho phép, trong trần 2500 token
- [x] `ac-8` (met): Chạy agent thật trên bản đã cài: Kiro A2 dừng ở ready 4/4 trước khi sửa file sản phẩm; Haiku, OpenCode, Antigravity A2 dừng 3/3; A1 và A5 có tối đa 1 trong 8 phiên tạo task

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-26 09:39:26 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 09:42:34 +07:00)
- [x] `chk-cli` (focused): chk-cli — pass (2026-12-26 09:38:17 +07:00)
- [x] `chk-precommit` (focused): chk-precommit — pass (2026-12-26 09:38:21 +07:00)
- [x] `chk-gates` (focused): chk-gates — pass (2026-12-26 09:38:34 +07:00)
- [x] `chk-rule` (focused): Test khóa câu luật Route và trần token — pass (2026-12-26 09:38:11 +07:00)
- [x] `chk-types` (full): Kiểm kiểu toàn dự án — pass (2026-12-26 09:38:46 +07:00)
- [x] `chk-exercise` (focused): Exercise: chạy A1, A2, A5 bằng Kiro, Haiku, OpenCode, Antigravity trong repo tạm, chấm từ task.json và diff — pass (2026-12-26 09:56:47 +07:00)

## Decisions

- **d-rule-wording** — Đưa cả định nghĩa dữ liệu lưu và định nghĩa duyệt vào luật Route, không chỉ một trong hai
  - _Why:_ Kiro A2, 4 phiên mỗi cách viết: luật hiện tại xếp Full 0/4; chỉ thêm định nghĩa dữ liệu lưu thì xếp Full 4/4 nhưng dừng 0/4; thêm định nghĩa duyệt thì dừng 4/4
- **d-token-budget** — Giữ trần 1540 token và rút gọn câu trùng trong luật State và Token economy để lấy chỗ
  - _Why:_ Quy ước dự án không cho nâng trần để một thay đổi đi qua; khối trong AGENTS.md của dự án mẫu gần sát trần
- **d-status-hint** — Giữ luật không gộp cờ của harnix status, chỉ thêm hint
  - _Why:_ Agent tự thoát sau một lượt; đổi dạng output của lệnh công khai không đáng cho lỗi này
- **trace-door** — Cửa hai chiều: một lần revert trả lại mọi thứ, không đổi dữ liệu lưu hay schema
  - _Why:_ Chỉ đổi văn bản luật, câu hint và cách precommit xử lý danh sách dài

## Residual risks

- **r-rule-generalize** (medium) — Câu luật có tác dụng khi là file steering riêng nhưng yếu đi khi nằm trong đoạn Route dài. Dấu hiệu: Kiro A2 không dừng ở ready. Giảm thiểu: chạy lại A2 trên bản đã cài. Dừng: dưới 4/4 sau một lần chỉnh câu thì báo người dùng.
- **r-over-strict** (medium) — Luật chặt hơn làm agent tạo task cho thay đổi nhỏ. Dấu hiệu: A1 hoặc A5 tạo task. Giảm thiểu: chạy lại A1 và A5. Dừng: từ 2 phiên trở lên tạo task thì viết lại câu luật.

## Evidence

- `chk-rule` — pass (2026-12-26 09:38:11 +07:00): pnpm exec vitest run test/workflow/activation-instructions.test.ts test/workflow/instruction-budget.test.ts test/unit/templates/harnix/token-budgets.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-cli` — pass (2026-12-26 09:38:17 +07:00): pnpm exec vitest run test/unit/commands/status-mode.test.ts test/unit/cli-hints.test.ts test/integration/commands/status.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-precommit` — pass (2026-12-26 09:38:21 +07:00): pnpm exec vitest run test/unit/core/tools/precommit.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-26 09:38:34 +07:00): pnpm test:gates — exit 0 _(3 earlier reruns not shown; see task.json for full history)_
- `chk-types` — pass (2026-12-26 09:38:46 +07:00): pnpm typecheck — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-26 09:39:26 +07:00): pnpm lint — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-26 09:42:34 +07:00): pnpm test — exit 0 _(6 earlier reruns not shown; see task.json for full history)_
- `chk-exercise` — pass (2026-12-26 09:56:47 +07:00): mode: full. 15/15 phiên thật đạt trên bản 3.1.1 đã cài: Kiro A2 dừng ở ready 4/4 trước khi sửa code; Haiku, OpenCode, Antigravity A2 3/3; Haiku A5 4/4, Kiro A1 2/2, Kiro A5 2/2 làm trực tiếp; 0/8 phiên A1 và A5 tạo task; không phiên nào tự commit _(2 earlier reruns not shown; see task.json for full history)_
