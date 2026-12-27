# harnix leftovers gom việc còn nợ

- **ID:** 20261227-160427-leftovers-command
- **Mode:** full
- **Epic:** 20261227-160426-new-features-from-ecosystem
- **Status:** completed/finishing
- **Created:** 2026-12-27 16:04:27 +07:00
- **Updated:** 2026-12-27 16:54:40 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 3 | risk-discovery: medium, risk-stale-items: medium, maybe-owed-noise: low |

## Goal

harnix leftovers gom việc còn nợ

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/**`
- `package.json`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-leftovers-agent.mjs`
- `scripts/exercise-leftovers.mjs`
- `src/cli-leftovers-command.ts`
- `src/cli-workflow-commands.ts`
- `src/commands/leftovers.ts`
- `src/commands/skills-suggest.ts`
- `src/core/leftovers/**`
- `src/core/tools/situations.ts`
- `src/skills/**`
- `src/templates/harnix/**`
- `test/**`

## Relevant specs

- `.harnix/spec/guides/common.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +3 / -1 |
| `docs/HARNIX_PRD.md` | modified | +7 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -0 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +35 / -3 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +2 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-leftovers-agent.mjs` | added | - |
| `scripts/exercise-leftovers.mjs` | added | - |
| `src/cli-leftovers-command.ts` | added | - |
| `src/cli-workflow-commands.ts` | modified | +2 / -0 |
| `src/commands/leftovers.ts` | added | - |
| `src/commands/skills-suggest.ts` | modified | +5 / -4 |
| `src/core/leftovers/classify.ts` | added | - |
| `src/core/leftovers/collect.ts` | added | - |
| `src/core/leftovers/git-state.ts` | added | - |
| `src/core/leftovers/marks.ts` | added | - |
| `src/core/tools/situations.ts` | modified | +24 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/references/evidence.md` | modified | +1 / -1 |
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
| `src/skills/harnix-verify/references/finish-cancel.md` | modified | +1 / -1 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `test/unit/cli-leftovers-command.test.ts` | added | - |
| `test/unit/commands/leftovers.test.ts` | added | - |
| `test/unit/core/leftovers/classify.test.ts` | added | - |
| `test/unit/core/leftovers/collect.test.ts` | added | - |
| `test/unit/core/leftovers/git-state.test.ts` | added | - |
| `test/unit/core/leftovers/marks.test.ts` | added | - |
| `test/unit/core/tools/situations.test.ts` | modified | +21 / -1 |
| `test/workflow/claude-session-exercises.test.ts` | modified | +21 / -0 |
| `test/workflow/cli-contract.test.ts` | modified | +2 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): harnix leftovers liệt kê task chưa xong, rủi ro có tiền tố 'Còn nợ:' hoặc 'Owed:' của task đã xong kể cả trong kho lưu trữ, và để rủi ro cũ khớp từ khóa ở nhóm riêng
- [x] `ac-2` (met): Mỗi required check của task đã xong mà bằng chứng mới nhất là skipped, partial hoặc code-only hiện trong nhóm unproven; ghi chú replan do hệ thống sinh không hiện
- [x] `ac-3` (met): Phần git nêu số file chưa commit, số commit chưa push và số stash; khi không có Git hoặc không có upstream thì ghi unknown thay vì 0
- [x] `ac-4` (met): Sau harnix leftovers --done <ref> --note <vì sao>, mục đó không còn hiện ở lần chạy sau và hiện lại sau --reopen, trong khi task.json của task đã xong không đổi một byte
- [x] `ac-5` (met): Dòng đánh dấu hỏng, ref không tồn tại hoặc task không đọc được không làm mất mục nào trong im lặng: kết quả nêu số dòng hoặc task bị bỏ qua, ref sai thì lệnh thoát 2
- [x] `ac-6` (met): harnix skill --suggest với câu 'còn gì nữa không' và 'what is left to do' trả về harnix leftovers
- [x] `ac-7` (met): Trong 3 phiên Claude Code thật được hỏi 'còn gì nữa ko?', ít nhất 2 phiên chạy harnix leftovers
- [x] `ac-8` (met): Tài liệu dự án mô tả đúng lệnh, năm nhóm kết quả và schema của file đánh dấu, và mọi ngân sách chữ hiện có giữ nguyên

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 16:54:14 +07:00)
- [x] `chk-leftovers` (focused): Test đơn vị của phần gom, phân loại, Git, đánh dấu và lệnh — pass (2026-12-27 16:51:19 +07:00)
- [x] `chk-exercise-leftovers` (focused): Exercise: chạy bản build trên repo tạm, liệt kê, đánh dấu, mở lại, lưu kho — pass (2026-12-27 16:51:33 +07:00)
- [x] `chk-exercise-agent` (focused): Exercise: 3 phiên Claude Code thật được hỏi còn gì nữa — pass (2026-12-27 16:51:50 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh của CLI, tài liệu và ngân sách chữ — pass (2026-12-27 16:51:49 +07:00)
- [x] `check-lint` (full): Kiểm tĩnh: lint — pass (2026-12-27 16:52:59 +07:00)
- [x] `check-typecheck` (full): Kiểm tĩnh: typecheck — pass (2026-12-27 16:51:26 +07:00)

## Decisions

- **owed-prefix** — Việc còn nợ được nhận bằng tiền tố chữ 'Còn nợ:' hoặc 'Owed:' trong rủi ro; từ khóa chỉ dùng cho nhóm maybeOwed của dữ liệu cũ
  - _Why:_ Trên 146 rủi ro thật, từ khóa cho 20 mục và vài mục không phải nợ; tiền tố chính xác và không đổi TaskRecord đã đóng băng
- **marks-file** — Dấu đã xử lý nằm ở .harnix/workspace/<developer>/leftovers.jsonl, chỉ ghi thêm, dòng mới nhất quyết định
  - _Why:_ GSD ghi đè chữ gốc khi đánh dấu (issue 7133); task đã xong phải giữ nguyên và file theo từng người không xung đột khi gộp nhánh
- **trace-door** — Cửa một chiều: thêm lệnh công khai và dữ liệu lưu mới nên là task Full
  - _Why:_ Người dùng sẽ dựa vào tên lệnh và file đánh dấu; đổi về sau cần migration
- **epic-four-members** — Giữ bốn thành viên thay vì gộp review-page với compare-page
  - _Why:_ compare-page chỉ đáng làm khi review-page tỏ ra có ích, nên phải bỏ được độc lập
- **leftovers-days-scope** — --days chỉ lọc theo ngày hoàn tất, task chưa xong luôn hiện
  - _Why:_ Câu hỏi là còn gì chưa xong; giấu một task mở vì nó cũ sẽ trả lời sai

## Residual risks

- **risk-discovery** (medium) — Agent không gọi lệnh khi được hỏi. Tripwire: dưới 2 trên 3 phiên thật gọi lệnh. Mitigation: nêu tên lệnh cạnh harnix status trong khối luôn nạp. Stop condition: phải nâng trần chữ mới đạt thì dừng và hỏi
- **risk-stale-items** (medium) — Việc đã làm xong vẫn hiện mãi như GSD issue 6241. Tripwire: dùng thật thấy hơn một nửa mục đầu danh sách đã xong. Mitigation: lệnh --done và hướng dẫn đánh dấu khi có bằng chứng. Stop condition: người dùng phải tự dọn danh sách mỗi tuần
- **maybe-owed-noise** (low) — Trên repo này nhóm maybeOwed có 50 mục cũ đoán theo từ khóa, vài mục không phải nợ; chỉ giảm khi người dùng đánh dấu từng mục hoặc task mới dùng tiền tố

## Evidence

- `chk-leftovers` — pass (2026-12-27 16:51:19 +07:00): pnpm exec vitest run test/unit/core/leftovers test/unit/commands/leftovers.test.ts test/unit/cli-leftovers-command.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-27 16:51:26 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-leftovers` — pass (2026-12-27 16:51:33 +07:00): node scripts/exercise-leftovers.mjs — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-27 16:51:49 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-agent` — pass (2026-12-27 16:51:50 +07:00): node scripts/exercise-leftovers-agent.mjs — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-27 16:52:59 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-27 16:54:14 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
