# Agent tự tìm ra tool phù hợp ở mọi nền tảng

- **ID:** 20261226-182034-tool-discovery-guides
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** planning/planning
- **Created:** 2026-12-26 18:20:34 +07:00
- **Updated:** 2026-12-26 22:07:25 +07:00

**Verdict:** PENDING — 0/13 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/13 met or waived |
| Required checks | 0% | 0/7 passed |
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

## Acceptance criteria

- [ ] `ac-1` (pending): Trong repo có Harnix, hook context in một dòng nêu `harnix tool` cùng vài tình huống dùng, kể cả khi không có task
- [ ] `ac-2` (pending): Khối luật luôn nạp nhắc `harnix tool` cho nền tảng không có hook và vẫn trong trần 1540 token
- [ ] `ac-3` (pending): `harnix skill --suggest` trả tool phù hợp cùng lệnh `--help` của nó; với bộ 16 câu tình huống (8 tiếng Việt, 8 tiếng Anh), tool đúng đứng đầu trong ít nhất 13 câu
- [ ] `ac-4` (pending): Với bộ 8 câu không cần tool, `harnix skill --suggest` không trả tool nào trong ít nhất 7 câu
- [ ] `ac-5` (pending): Trên Claude Code, lệnh test hoặc build nối vào `tail`, `head` hoặc `grep` nhận một dòng nhắc `run-summary`, tối đa một lần mỗi phiên; lệnh khác không bị nhắc
- [ ] `ac-6` (pending): Nhắc uỷ thác khi gọi subagent chỉ hiện một lần mỗi phiên thay vì lặp ở mọi lần gọi
- [ ] `ac-7` (pending): `harnix tool <tên> --help` của mọi tool có một ví dụ, và mỗi ví dụ chạy được trên fixture
- [ ] `ac-8` (pending): Gọi tên tool không có thật trả hint nêu tool gần nghĩa nhất khi có, ví dụ `screenshot` dẫn tới `browser`
- [ ] `ac-9` (pending): Agent thật nhận yêu cầu không nhắc tên tool: số phiên tự gọi đúng tool tăng so với bản trước khi sửa, cùng kịch bản và cùng số phiên; ở kịch bản không cần tool, tối đa 1 trong 6 phiên gọi thừa
- [ ] `ac-10` (pending): Khối luật luôn nạp yêu cầu nạp `harnix-research` trước khi tìm trên web, kể cả khi research chỉ là một phần của task; khối vẫn trong trần 1540 token
- [ ] `ac-11` (pending): `harnix skill --suggest` đưa `harnix-research` lên đầu trong ít nhất 7 trên 8 câu tiếng Việt về tìm hiểu, so sánh, khảo sát hoặc tìm trên mạng, gồm cả câu không có chữ research; 4 câu không cần research thì không trả skill này
- [ ] `ac-12` (pending): Skill `harnix-research` có reference cho khảo sát rộng: chia 3 đến 5 câu hỏi không chồng nhau, mỗi subagent tối đa 12 lượt tìm và trả kết quả dở kèm chỗ còn thiếu khi hết lượt, trích nguyên văn cho số quan trọng, một lượt bổ sung, làm tuần tự khi không có subagent; báo cáo có tóm tắt đầu, link tại chỗ và mục chưa giải quyết; được ghi file khi người dùng yêu cầu file
- [ ] `ac-13` (pending): Agent thật nhận 3 yêu cầu research tiếng Việt: số phiên nạp `harnix-research` tăng so với bản trước khi sửa, và câu trả lời cuối của mọi phiên có nạp skill đều có link nguồn

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-guide` (focused): Gợi ý tool tới được agent, trong trần token — chưa chạy / not yet run
- [ ] `chk-suggest` (focused): Gợi ý tool theo tình huống — chưa chạy / not yet run
- [ ] `chk-hook` (focused): Hook nhắc đúng lúc và không lặp — chưa chạy / not yet run
- [ ] `chk-exercise` (focused): Exercise: chạy agent thật trước và sau khi sửa — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu TypeScript — chưa chạy / not yet run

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

_None recorded yet._
