# repo-map --changed và --context, nhắc repo-map khi viết prompt

- **ID:** 20261217-210958-repo-map-changed-context
- **Mode:** full
- **Epic:** 20261217-210956-agent-currency-repo-map-diff
- **Status:** completed/finishing
- **Created:** 2026-12-17 21:09:58 +07:00
- **Updated:** 2026-12-17 22:08:03 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | changed-symbol-mismatch: medium, always-loaded-over-budget: low |

## Goal

repo-map --changed và --context, nhắc repo-map khi viết prompt

## Relevant paths

- `AGENTS.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `scripts/audit/catalog.mjs`
- `src/cli-helpers.ts`
- `src/cli-workflow-commands.ts`
- `src/commands/repo-map-internal.ts`
- `src/core/repo-map/changed.ts`
- `src/core/repo-map/compact.ts`
- `src/core/repo-map/context.ts`
- `src/skills/harnix-plan/references/delegation.md`
- `src/skills/harnix-review/SKILL.md`
- `src/templates/harnix/activation.ts`
- `test/unit/core/repo-map`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +31 / -31 |
| `docs/HARNIX_PRD.md` | modified | +3 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +3 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-helpers.ts` | modified | +37 / -10 |
| `src/cli-repo-map-command.ts` | added | - |
| `src/cli-workflow-commands.ts` | modified | +3 / -37 |
| `src/commands/repo-map-diff.ts` | added | - |
| `src/commands/repo-map-internal.ts` | modified | +4 / -3 |
| `src/commands/update.ts` | modified | +69 / -12 |
| `src/core/doctor/project.ts` | modified | +3 / -1 |
| `src/core/managed/agents-block.ts` | added | - |
| `src/core/managed/agents-file.ts` | added | - |
| `src/core/repo-map/changed-parse.ts` | added | - |
| `src/core/repo-map/changed.ts` | added | - |
| `src/core/repo-map/context.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +2 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `src/templates/harnix/agents.ts` | modified | +11 / -6 |
| `test/integration/commands/repo-map-diff.test.ts` | added | - |
| `test/unit/cli-helpers.test.ts` | modified | +2 / -2 |
| `test/unit/cli-repo-map-command.test.ts` | added | - |
| `test/unit/core/managed/agents-block.test.ts` | added | - |
| `test/unit/core/managed/agents-file.test.ts` | added | - |
| `test/unit/core/repo-map/changed-parse.test.ts` | added | - |
| `test/unit/core/repo-map/changed.test.ts` | added | - |
| `test/unit/core/repo-map/context.test.ts` | added | - |
| `test/workflow/cli-contract.test.ts` | modified | +2 / -0 |
| `test/workflow/templates.test.ts` | modified | +8 / -2 |

## Acceptance criteria

- [x] `ac-1` (met): harnix repo-map --context <path> in đúng một dòng JSON gồm outline, impact và tests của path (mỗi phần tối đa 10 mục, --limit 1-20 đổi trần; --format compact rút gọn); path không có trong chỉ mục trả not-found kèm suggestions như --outline; dùng chung với chế độ khác báo lỗi nêu lệnh đúng
- [x] `ac-2` (met): harnix repo-map --changed <base> (so với working tree) hoặc <base>..<head> liệt kê file đổi: path, status A/M/D/R, số dòng thêm và xóa; tối đa 20 file mỗi trang, trang kế bằng --offset <nextOffset>; mỗi file có symbols bị ảnh hưởng (symbol giao với hunk đổi) đọc từ nội dung phía head, và khi không có <head> thì thêm dependents và tests từ chỉ mục
- [x] `ac-3` (met): --changed và --context chỉ đọc và không dùng shell: ref bắt đầu bằng - hoặc có ký tự ngoài [A-Za-z0-9._/@^~-], thư mục không phải repo Git, ref không tồn tại hay git quá hạn 10 giây đều ra lỗi JSON một dòng có hint (không crash, không in đường dẫn tuyệt đối)
- [x] `ac-4` (met): Khối chỉ dẫn luôn nạp, harnix-plan reference delegation và harnix-review nêu: khi viết prompt, brief hoặc plan cho agent khác phải ghi sẵn lệnh harnix repo-map nó chạy đầu tiên, và dùng --changed <base>..<head> để so sánh nhánh hoặc review diff; mọi trần token trong token-budgets.json giữ nguyên và test:gates xanh
- [x] `ac-5` (met): Tài liệu và bản phát hành đồng bộ: README, AGENTS.md gốc, PRD, WORKFLOW, IMPLEMENTATION_PLAN, scripts/audit/catalog.mjs mô tả --context và --changed; pnpm version:sync 2.47.0 --fold-dev đóng epic kèm CHANGELOG; pnpm test:gates xanh

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 22:07:00 +07:00)
- [x] `check-repomap` (focused): Test tập trung repo-map: --context, --changed, validate cờ, git runner — pass (2026-12-17 22:03:50 +07:00)
- [x] `check-gates` (focused): Gate hợp đồng nhanh: docs, cli-contract, skill, ngân sách token, catalog audit — pass (2026-12-17 22:04:05 +07:00)
- [x] `check-static` (full): Typecheck chỉ-đọc — pass (2026-12-17 22:04:15 +07:00)

## Decisions

- **trace-door** — Cửa hai chiều về mã (cờ mới chỉ đọc, một revert hoàn nguyên) nhưng đóng epic bằng bản minor nên tên cờ sau phát hành là hợp đồng công khai.
  - _Why:_ Chọn tên --changed và --context ngay từ plan, không đổi sau.
- **changed-head-source** — --changed chỉ có dependents và tests khi không có <head>; với <head> đọc symbol từ git show và đặt headSource=git vì chỉ mục phản ánh working tree.
  - _Why:_ Không xây chỉ mục theo ref (ngoài phạm vi, nặng); nói rõ giới hạn thay vì trả số liệu sai.
- **no-hook-change** — Không đổi hook và không thêm soft-block: PreToolUse đã nhắc repo-map và ủy thác; chưa có số đo audit cho thấy cần chặn.
  - _Why:_ Giữ nguyên tắc hook không bao giờ chặn.
- **trace-exercise-repomap** — mode: full. dist/cli.js: --context (compact), --changed HEAD~3..HEAD (headSource git), --changed HEAD (working-tree, deps/tests); ref không hợp lệ, không tồn tại và path lạ đều trả JSON một dòng kèm hint
  - _Why:_ exercise chạy thật trên repo này

## Residual risks

- **changed-symbol-mismatch** (medium) — Tripwire: fixture git thật cho symbol bị ảnh hưởng sai khi hunk nằm giữa hai symbol, file xóa hoặc đổi tên. Mitigation: giao hunk phía head với symbol từ nội dung head, test từng nhánh. Stop condition: nếu không sửa được trong một vòng, chỉ trả path, status, +/- không có symbol.
- **always-loaded-over-budget** (low) — Tripwire: instruction-budget đỏ sau khi thêm câu vào Rule 10. Mitigation: rút gọn chữ cũ cùng rule. Stop condition: không nâng trần; nếu vẫn không đủ, chỉ đặt chỉ dẫn ở delegation.md và harnix-review.

## Evidence

- `check-repomap` — pass (2026-12-17 22:03:50 +07:00): pnpm vitest run test/unit/core/repo-map test/integration/commands/repo-map-internal.test.ts test/unit/cli-helpers.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-gates` — pass (2026-12-17 22:04:05 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-static` — pass (2026-12-17 22:04:15 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-17 22:07:00 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
