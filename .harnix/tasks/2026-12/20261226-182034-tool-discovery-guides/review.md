# Agent tự tìm ra tool phù hợp ở mọi nền tảng

- **ID:** 20261226-182034-tool-discovery-guides
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** completed/finishing
- **Created:** 2026-12-26 18:20:34 +07:00
- **Updated:** 2026-12-26 23:42:19 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 13/13 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 2 | r-tip-noise: medium, r-token: medium |

## Goal

Agent tự tìm ra tool phù hợp ở mọi nền tảng

## Relevant paths

- `src/commands/internal-context.ts`
- `src/commands/pretool-hint.ts`
- `src/commands/skills-suggest.ts`
- `src/core/context/effective-context.ts`
- `src/core/tools/help.ts`
- `src/core/tools/registry.ts`
- `src/skills/harnix-plan/SKILL.md`
- `src/skills/harnix-research/SKILL.md`
- `src/skills/harnix-verify/references/tools.md`
- `src/templates/harnix/activation.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +3 / -3 |
| `CHANGELOG.md` | modified | +8 / -17 |
| `README.md` | modified | +10 / -10 |
| `docs/HARNESS_RESEARCH.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +3 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +1 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +1 / -1 |
| `src/commands/internal-context-cli.ts` | modified | +4 / -1 |
| `src/commands/internal-context.ts` | modified | +47 / -4 |
| `src/commands/pretool-hint.ts` | modified | +20 / -31 |
| `src/commands/pretool-pipe.ts` | added | - |
| `src/commands/skills-suggest.ts` | modified | +25 / -0 |
| `src/core/context/effective-context.ts` | modified | +8 / -0 |
| `src/core/context/session-cache.ts` | modified | +3 / -3 |
| `src/core/tools/env-check.ts` | modified | +1 / -0 |
| `src/core/tools/guard.ts` | modified | +1 / -0 |
| `src/core/tools/json-select.ts` | modified | +9 / -7 |
| `src/core/tools/office-text.ts` | modified | +1 / -0 |
| `src/core/tools/port-who.ts` | modified | +1 / -0 |
| `src/core/tools/precommit.ts` | modified | +1 / -0 |
| `src/core/tools/prove-test.ts` | modified | +6 / -2 |
| `src/core/tools/redact.ts` | modified | +1 / -0 |
| `src/core/tools/run.ts` | modified | +5 / -5 |
| `src/core/tools/session-report.ts` | modified | +1 / -0 |
| `src/core/tools/session/opencode.ts` | modified | +2 / -2 |
| `src/core/tools/situations.ts` | added | - |
| `src/core/tools/skill-scan.ts` | modified | +1 / -0 |
| `src/core/tools/text-check.ts` | modified | +1 / -0 |
| `src/core/workflow/batch-validate.ts` | modified | +17 / -2 |
| `src/core/workflow/technique-triggers.ts` | modified | +1 / -1 |
| `src/skills/catalog.ts` | modified | +6 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-research/SKILL.md` | modified | +3 / -3 |
| `src/skills/harnix-research/references/broad-survey.md` | added | - |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |

_(17 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Trong repo có Harnix, hook context in một dòng nêu `harnix tool` cùng vài tình huống dùng, kể cả khi không có task
- [x] `ac-2` (met): Khối luật luôn nạp nhắc `harnix tool` cho nền tảng không có hook và vẫn trong trần 1540 token
- [x] `ac-3` (met): `harnix skill --suggest` trả tool phù hợp cùng lệnh `--help` của nó; với bộ 16 câu tình huống (8 tiếng Việt, 8 tiếng Anh), tool đúng đứng đầu trong ít nhất 13 câu
- [x] `ac-4` (met): Với bộ 8 câu không cần tool, `harnix skill --suggest` không trả tool nào trong ít nhất 7 câu
- [x] `ac-5` (met): Trên Claude Code, lệnh test hoặc build nối vào `tail`, `head` hoặc `grep` nhận một dòng nhắc `run-summary`, tối đa một lần mỗi phiên; lệnh khác không bị nhắc
- [x] `ac-6` (met): Nhắc uỷ thác khi gọi subagent chỉ hiện một lần mỗi phiên thay vì lặp ở mọi lần gọi
- [x] `ac-7` (met): `harnix tool <tên> --help` của mọi tool có một ví dụ, và mỗi ví dụ chạy được trên fixture
- [x] `ac-8` (met): Gọi tên tool không có thật trả hint nêu tool gần nghĩa nhất khi có, ví dụ `screenshot` dẫn tới `browser`
- [x] `ac-9` (met): Agent thật nhận yêu cầu không nhắc tên tool: số phiên tự gọi đúng tool tăng so với bản trước khi sửa, cùng kịch bản và cùng số phiên; ở kịch bản không cần tool, tối đa 1 trong 6 phiên gọi thừa
- [x] `ac-10` (met): Khối luật luôn nạp yêu cầu nạp `harnix-research` trước khi tìm trên web, kể cả khi research chỉ là một phần của task; khối vẫn trong trần 1540 token
- [x] `ac-11` (met): `harnix skill --suggest` đưa `harnix-research` lên đầu trong ít nhất 7 trên 8 câu tiếng Việt về tìm hiểu, so sánh, khảo sát hoặc tìm trên mạng, gồm cả câu không có chữ research; 4 câu không cần research thì không trả skill này
- [x] `ac-12` (met): Skill `harnix-research` có reference cho khảo sát rộng: chia 3 đến 5 câu hỏi không chồng nhau, mỗi subagent tối đa 12 lượt tìm và trả kết quả dở kèm chỗ còn thiếu khi hết lượt, trích nguyên văn cho số quan trọng, một lượt bổ sung, làm tuần tự khi không có subagent; báo cáo có tóm tắt đầu, link tại chỗ và mục chưa giải quyết; được ghi file khi người dùng yêu cầu file
- [x] `ac-13` (met): Agent thật nhận 3 yêu cầu research tiếng Việt: số phiên nạp `harnix-research` tăng so với bản trước khi sửa, và câu trả lời cuối của mọi phiên có nạp skill đều có link nguồn

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 23:35:06 +07:00)
- [x] `chk-guide` (focused): Gợi ý tool tới được agent, trong trần token — pass (2026-12-26 23:31:29 +07:00)
- [x] `chk-suggest` (focused): Gợi ý tool theo tình huống — pass (2026-12-26 23:30:11 +07:00)
- [x] `chk-hook` (focused): Hook nhắc đúng lúc và không lặp — pass (2026-12-26 23:30:33 +07:00)
- [x] `chk-exercise` (focused): Exercise: chạy agent thật trước và sau khi sửa — pass (2026-12-26 23:29:47 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-26 23:35:59 +07:00)
- [x] `chk-types` (full): Kiểm kiểu TypeScript — pass (2026-12-26 23:36:15 +07:00)

## Decisions

- **d-channels** — Đưa gợi ý vào hook, khối luôn nạp và `--suggest`, không chỉ sửa reference
  - _Why:_ Reference `tools` được mở 0 lần nên sửa riêng nó không tới được agent
- **d-hook-state** — Chống lặp theo phiên cần một slot nhỏ trong `.harnix/tmp/`
  - _Why:_ Hook PreToolUse hiện không giữ trạng thái; nếu test hợp đồng cấm ghi thì bỏ ac-6 và báo người dùng thay vì nới test
- **d-research-here** — Sửa việc skill research không được dùng ngay trong task này
  - _Why:_ Cùng nguyên nhân (agent không được chỉ tới đúng lúc) và cùng các file activation.ts, skills-suggest.ts
- **d-broad-survey** — Khảo sát rộng là một reference riêng, không đổi phần chính của skill
  - _Why:_ Phần chính vẫn đúng cho câu hỏi hẹp; tách ra thì chỉ tốn token khi cần

## Residual risks

- **r-tip-noise** (medium) — Gợi ý làm agent gọi tool thừa. Dấu hiệu: kịch bản không cần tool có hơn 1 trong 6 phiên gọi. Giảm thiểu: đo trước và sau. Dừng: bỏ gợi ý gây thừa rồi đo lại một lần
- **r-token** (medium) — Khối luôn nạp đã sát trần 1540. Dấu hiệu: `instruction-budget` đỏ. Giảm thiểu: rút chữ trùng. Dừng: nếu phải bỏ một luật đang được test ghim thì hỏi người dùng

## Evidence

- `chk-exercise` — pass (2026-12-26 23:29:47 +07:00): mode: full; 24 phiên agent thật trước và 48 phiên sau (Claude Haiku, Kiro v3, OpenCode), đếm từ nhật ký: cần tool 0/9 thành 6/9, nạp harnix-research 0/9 thành 7/9 và cả 7 câu trả lời có link nguồn, gọi thừa 0/6; chạy lại 3 phiên trên bản build cuối; OpenCode không gọi tool lần nào _(1 earlier rerun not shown; see task.json for full history)_
- `chk-guide` — pass (2026-12-26 23:31:29 +07:00): pnpm exec vitest run test/workflow test/unit/core/context test/unit/core/tools/help.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-suggest` — pass (2026-12-26 23:30:11 +07:00): pnpm exec vitest run test/unit/commands test/unit/core/tools/registry.test.ts test/workflow/skill-routing.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-hook` — pass (2026-12-26 23:30:33 +07:00): pnpm exec vitest run test/unit/commands test/platform — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-26 23:35:06 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-26 23:35:59 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-26 23:36:15 +07:00): pnpm typecheck — exit 0
