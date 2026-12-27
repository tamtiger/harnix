# Bớt bước kết thúc task và ghi chú nháp trong context

- **ID:** 20261227-133117-trim-finish-steps-and-draft-notes
- **Mode:** full
- **Follow-up of:** 20261227-133028-restore-context-after-compaction
- **Status:** completed/finishing
- **Created:** 2026-12-27 13:31:17 +07:00
- **Updated:** 2026-12-27 16:38:48 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 3 | risk-lite-defect: medium, risk-note-lost: low, lite-skips-verify-skill: low |

## Goal

Mỗi task tốn ít lời gọi Harnix hơn, và agent chỉ thấy ghi chú đã lặp lại hoặc đã được duyệt.

## Relevant paths

- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `scripts/exercise-lite-calls.mjs`
- `src/core/journal/learning-summary.ts`
- `src/core/workflow/skill-hints.ts`
- `src/skills/harnix-implement/SKILL.md`
- `src/skills/harnix-verify/SKILL.md`
- `src/templates/harnix/workflow.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -3 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +2 / -2 |
| `package.json` | modified | +1 / -1 |
| `scripts/claude-session.mjs` | added | - |
| `scripts/exercise-claude-compact.mjs` | modified | +16 / -100 |
| `scripts/exercise-lite-calls.mjs` | added | - |
| `src/core/journal/learning-summary.ts` | modified | +7 / -12 |
| `src/core/workflow/skill-hints.ts` | modified | +4 / -3 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +4 / -4 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +5 / -5 |
| `src/skills/harnix-verify/references/gates.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/task-state.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/workflow-routing.md` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +3 / -3 |
| `test/unit/core/context/effective-context.test.ts` | modified | +2 / -0 |
| `test/unit/core/journal/learning-summary.test.ts` | modified | +21 / -19 |
| `test/unit/core/workflow/preflight.test.ts` | modified | +1 / -0 |
| `test/unit/core/workflow/skill-hints.test.ts` | modified | +7 / -3 |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +3 / -3 |
| `test/workflow/claude-session-exercises.test.ts` | added | - |
| `test/workflow/field-exercise-scripts.test.ts` | modified | +0 / -28 |
| `test/workflow/skill-sources.test.ts` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Skill harnix-implement và harnix-verify hướng dẫn kết thúc task bằng một lệnh gộp, không yêu cầu chạy riêng bước verifying/verifying khi mọi check bắt buộc do lệnh gộp chạy.
- [x] `ac-2` (met): Task Lite đơn lẻ không còn nhận lời nhắc phải chạy harnix-review trước khi kết thúc; task Full đơn lẻ và epic vẫn nhận.
- [x] `ac-3` (met): Context của hook và harnix workflow --preflight chỉ hiện ghi chú learning ở trạng thái candidate, không hiện draft; harnix learning vẫn liệt kê đủ draft.
- [x] `ac-4` (met): Tổng số byte của harnix-implement/SKILL.md, harnix-verify/SKILL.md và workflow.md không tăng, và không trần token nào bị nâng.
- [x] `ac-5` (met): Trong 3 phiên agent thật làm cùng một task Lite, trung vị số lời gọi harnix workflow thấp hơn 3 phiên trên bản trước, và mọi phiên đều kết thúc task với check đạt.
- [x] `ac-6` (met): Tài liệu và CHANGELOG khớp với hành vi mới, và phiên bản được tăng một lần.

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-27 16:36:29 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 16:38:31 +07:00)
- [x] `chk-focus` (focused): chk-focus — pass (2026-12-27 16:35:46 +07:00)
- [x] `chk-exercise-calls` (focused): Exercise: đếm lời gọi harnix workflow của 3 phiên agent thật trước và sau — pass (2026-12-27 16:35:34 +07:00)
- [x] `chk-gates` (focused): chk-gates — pass (2026-12-27 16:36:00 +07:00)
- [x] `check-typecheck` (full): check-typecheck — pass (2026-12-27 16:34:23 +07:00)

## Decisions

- **trace-door** — Đổi được hai chiều: hoàn tác bằng một bản vá, không đổi dữ liệu đã lưu.
  - _Why:_ Ghi chú nháp vẫn nằm trong nhật ký, chỉ không hiện ra.
- **dec-lite-review** — Bỏ yêu cầu review riêng cho task Lite, giữ cho Full và epic.
  - _Why:_ Chỉ 7/129 task Lite đơn lẻ có review; người dùng muốn việc nhỏ tốn ít token và thời gian.
- **only-candidate-notes** — Context và preflight chỉ hiện note candidate
  - _Why:_ Note draft mới gặp ở một task và phần lớn chỉ nói về task đó; harnix learning vẫn liệt kê đủ

## Residual risks

- **risk-lite-defect** (medium) — Lỗi ở task Lite lọt qua vì không còn nhắc review. Dấu hiệu: số task Lite phải sửa lại bằng follow-up tăng trong 30 ngày. Giảm thiểu: vẫn bắt buộc check và suite. Dừng: khôi phục lời nhắc nếu có hai lỗi mà review đáng ra đã thấy.
- **risk-note-lost** (low) — Một ghi chú nháp có ích không còn tự hiện ra. Dấu hiệu: agent lặp lại lỗi đã có trong ghi chú nháp. Giảm thiểu: harnix learning vẫn liệt kê đủ và người dùng duyệt được. Dừng: khôi phục nếu thấy hai trường hợp như vậy.
- **lite-skips-verify-skill** (low) — Trong 3 phiên Lite đo lại, 2 phiên kết thúc mà không nạp skill harnix-verify vì lệnh gộp nằm ngay trong workflow.md; mọi cổng vẫn chạy, nhưng bước tự đối chiếu diff với tiêu chí chỉ còn nhờ lời nhắc ở dòng lệnh đó

## Evidence

- `check-typecheck` — pass (2026-12-27 16:34:23 +07:00): pnpm typecheck — exit 0
- `chk-exercise-calls` — pass (2026-12-27 16:35:34 +07:00): node scripts/exercise-lite-calls.mjs — exit 0
- `chk-focus` — pass (2026-12-27 16:35:46 +07:00): pnpm exec vitest run test/unit/core/journal test/unit/core/context test/unit/core/workflow test/workflow — exit 0
- `chk-gates` — pass (2026-12-27 16:36:00 +07:00): pnpm test:gates — exit 0
- `check-lint` — pass (2026-12-27 16:36:29 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-27 16:38:31 +07:00): pnpm test — exit 0
