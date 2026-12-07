# Bổ sung hint có lệnh sửa chạy được cho các lỗi workflow hay gặp

- **ID:** 20261207-143718-cli-error-hints
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-07 14:37:18 +07:00
- **Updated:** 2026-12-07 15:22:55 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 3 | r-hint-noise: low, r-no-effect: medium, r-trim-unreproduced: low |

## Goal

Mọi lỗi workflow và repo-map mà agent hay gặp đều trả trường hint riêng (marker Gợi ý) nêu lệnh sửa chạy được, để giảm lượt thử sai cờ ở Kiro, Antigravity và Claude; không đổi hành vi cờ và không nâng trần token.

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-helpers.ts` | modified | +1 / -1 |
| `src/cli-hints.ts` | modified | +7 / -0 |
| `src/commands/workflow-command.ts` | modified | +9 / -15 |
| `src/commands/workflow-error-hints.ts` | modified | +95 / -0 |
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
| `test/unit/cli-hints.test.ts` | modified | +26 / -0 |
| `test/unit/commands/workflow-error-hints.test.ts` | modified | +105 / -1 |
| `test/workflow/cli-contract.test.ts` | modified | +4 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Các lỗi cờ và khởi tạo (workflow --criterion thiếu --met, --evidence chỉ đi với --criterion, --init thiếu tiêu đề hoặc thiếu --slug cho tiêu đề có dấu, --prd-file/--plan-file cần --mode full, --epic xung đột follow-up, --cancel thiếu JSON authorizedBy, repo-map nhận tối đa một cờ truy vấn) đều có trường hint nêu lệnh đúng.
- [x] `ac-2` (met): Các lỗi nội dung hợp đồng (contractRevision chỉ dùng khi obligation đổi lúc replan, phải persist replan trước contractRevision, thiếu tiêu chí nghiệm thu, giữ nguyên check đã fail, suite thiếu input source và test hoặc lệnh test từ verify-plan) có trường hint riêng nêu lệnh sửa như --replace-check hoặc ví dụ input, thay vì chỉ nhúng trong thông điệp.
- [x] `ac-3` (met): Lỗi thiếu giá trị của cờ (cờ --with-check đứng cuối lệnh, thông điệp argument missing) và lỗi --with-check rỗng đều có trường hint kèm ví dụ đúng id=...;command=...;criteria=...;input=....
- [x] `ac-4` (met): Cơ chế hint nằm ở một bảng duy nhất (gộp fixedHint và reasonHint), test hợp đồng khẳng định hint cho mọi thông điệp trên, docs/HARNIX_WORKFLOW.md nêu quy ước, và golden behavior-snapshot không đổi.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-07 15:22:27 +07:00)
- [x] `chk-hints-focused` (focused): Test hint lỗi workflow và repo-map — pass (2026-12-07 15:20:36 +07:00)
- [x] `chk-hints-gates` (focused): Test hợp đồng nhanh gồm golden và token — pass (2026-12-07 15:20:46 +07:00)

## Decisions

- **trace-door** — Cửa hai chiều: chỉ thêm hint vào lớp lệnh, không đổi thông điệp gốc, cờ hay exit code; một lần revert khôi phục toàn bộ.
  - _Why:_ Pass 1 của pre-ready-risk; Full vì chạm bề mặt CLI công khai và golden.
- **hint-in-command-layer** — Hint đặt ở src/commands/workflow-error-hints.ts, lõi src/core/workflow không chứa chuỗi hint.
  - _Why:_ Hướng phụ thuộc trong AGENTS.md và giữ nguyên thông điệp gốc để golden không đổi.
- **no-workflow-md-edit** — Không sửa workflow.md và không nâng trần token; lời khuyên đi theo lỗi.
  - _Why:_ workflow.md còn khoảng 77 token dưới trần 2500 và trần chỉ được giữ hoặc hạ; skillListing đã vượt trần 546/520 từ trước, ngoài phạm vi.
- **version-bump-2419** — Bump patch 2.41.9 và CHANGELOG khi hoàn tất; một commit riêng cho task này.
  - _Why:_ Người dùng yêu cầu 2026-12-07: mỗi task một commit không cần chờ xác nhận, có bump version.

## Residual risks

- **r-hint-noise** (low) — Hint thêm khiến thông điệp dài hoặc lặp với phần đã nhúng trong thông điệp. Tripwire: một thông điệp có hai dòng Gợi ý hoặc hint dài quá 300 ký tự. Mitigation: bảng chỉ nối khi chưa có marker, test khẳng định một marker. Stop condition: nếu golden hoặc test hiện có đổi ngoài mục tiêu thì dừng và replan.
- **r-no-effect** (medium) — Hint không làm giảm lượt thử sai vì agent không đọc trường hint. Tripwire: sau 2 tuần audit thấy failures hoặc flag-combination không giảm. Mitigation: đo lại bằng audit đã sửa của task audit-instrument-accuracy với --since ngày phát hành. Stop condition: không giảm sau hai lần đo thì xem lại hướng (cheat-sheet hoặc đổi hành vi cờ, cần duyệt).
- **r-trim-unreproduced** (low) — spec.trim is not a function (một lần ở Antigravity) không tái hiện được ở 2.41.8. Tripwire: audit sau này vẫn thấy lỗi TypeError dạng này. Mitigation: đo lại bằng audit với --since ngày phát hành bản 2.41.9; nếu còn thì tái hiện bằng đúng argv từ session đó. Stop condition: thấy lại lỗi thì mở task riêng, không sửa phỏng đoán.

## Evidence

- skipped (2026-12-07 15:10:16 +07:00): Task contract revised at persisted replan: Không tái hiện được TypeError spec.trim is not a function ở 2.41.8: Commander chặn cờ thiếu giá trị và chuỗi rỗng đi qua lỗi thường. Khoảng trống thật quan sát được là hai lỗi này không có trường hint.
- `chk-hints-focused` — pass (2026-12-07 15:20:36 +07:00): pnpm exec vitest run test/unit/commands test/integration/commands test/unit/core/workflow test/workflow/cli-contract.test.ts test/unit/cli-hints.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-hints-gates` — pass (2026-12-07 15:20:46 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-07 15:22:27 +07:00): pnpm test — exit 0
