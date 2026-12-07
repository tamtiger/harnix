# Sửa độ chính xác bộ đo audit agent (adapter, subagent, chỉ số tuân thủ)

- **ID:** 20261207-143635-audit-instrument-accuracy
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-07 14:36:35 +07:00
- **Updated:** 2026-12-07 15:07:53 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 11/11 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 3 | r-kiro-shape: medium, r-numbers-shift: low, r-sub-ordering: low |

## Goal

Làm cho scripts/audit đo đúng hành vi agent trên Claude Code, Kiro và Antigravity: khử trùng sự kiện lặp, đọc transcript subagent, nhận công cụ gốc của từng nền tảng, và định nghĩa lại các chỉ số tuân thủ sao cho kết luận cải tiến dựa trên số đo đáng tin.

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +24 / -5 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/adapters/antigravity.mjs` | modified | +24 / -3 |
| `scripts/audit/adapters/claude.mjs` | modified | +68 / -15 |
| `scripts/audit/adapters/kiro.mjs` | modified | +41 / -12 |
| `scripts/audit/common.mjs` | modified | +21 / -2 |
| `scripts/audit/metrics/cli.mjs` | modified | +5 / -2 |
| `scripts/audit/metrics/compliance.mjs` | modified | +6 / -1 |
| `scripts/audit/metrics/delegation.mjs` | modified | +1 / -1 |
| `scripts/audit/metrics/navigation.mjs` | modified | +4 / -2 |
| `scripts/audit/metrics/repo.mjs` | modified | +4 / -1 |
| `scripts/audit/metrics/skills.mjs` | modified | +21 / -8 |
| `scripts/audit/run.mjs` | modified | +1 / -1 |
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
| `test/support/audit-modules.ts` | modified | +10 / -2 |
| `test/workflow/audit/metrics-accuracy.test.ts` | added | - |
| `test/workflow/audit/native-tools.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Adapter Claude chỉ tạo sự kiện từ record assistant: một tool_use mang cùng id trong record api-request, api-request-blob hoặc api-request-shape không tạo thêm sự kiện command, read, edit, search hay subagent.
- [x] `ac-2` (met): Adapter Claude đọc cả projects/<dir>/<session>/subagents/agent-*.jsonl với child=true, nên childRepoMapShare, childSearchCalls và mainBulkReads tách được session con khỏi session chính.
- [x] `ac-3` (met): Adapter Kiro nhận read_files, grep_search, file_search, list_directory, sub_agent_start, orchestrate_subagent và disclose_context, nên repoMapShare, subagentPrompts và số lần nạp skill phản ánh công cụ gốc của Kiro.
- [x] `ac-4` (met): Adapter Antigravity nhận view_file, grep_search, replace_file_content, multi_replace_file_content, write_to_file, invoke_subagent và skill_harnix-*, và vẫn ghép kết quả đúng thứ tự.
- [x] `ac-5` (met): delegationRefLoaded đếm mọi biến thể lệnh nạp reference delegation (thêm --raw, thứ tự cờ khác, harnix-plan, harnix-implement hoặc harnix-verify) ở cả session chính và session con.
- [x] `ac-6` (met): repeatedReads chỉ tính một lần đọc lại khi cùng đường dẫn và cùng dải dòng (offset, limit, StartLine, EndLine); đọc phân trang khác dải không bị tính.
- [x] `ac-7` (met): editedBeforeAnySkill không tính sửa chỉ chạm file tài liệu (docs, README, file .md) và tính việc nạp skill qua đọc SKILL.md, disclose_context hoặc steering tự nạp.
- [x] `ac-8` (met): Test privacy và catalog-drift vẫn xanh: audit không dùng API ghi, tiến trình hay mạng, và catalog liệt kê đủ hành vi mới.
- [x] `ac-9` (met): Bộ phân loại lỗi trong scripts/audit/metrics/cli.mjs xếp các thông điệp hiện có (đã nêu hint hoặc không) vào loại đóng đúng thay vì other: --init thiếu tiêu đề, --prd-file cần --mode full, --epic xung đột follow-up, evidence chỉ đi với --criterion, và repo-map nhận tối đa một cờ truy vấn.
- [x] `ac-10` (met): reviewBeforeFinish tính subagent reviewer (code-reviewer, typescript-reviewer và tương tự) đã chạy trước lệnh finish.
- [x] `ac-11` (met): docs/AGENT_USAGE_AUDIT.md ghi lại định nghĩa mới của các chỉ số, các giới hạn đo còn lại, và việc số mới không so trực tiếp được với số cũ.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-07 15:07:50 +07:00)
- [x] `chk-audit-adapters` (focused): Test adapter và chỉ số audit — pass (2026-12-07 15:05:47 +07:00)
- [x] `chk-audit-gates` (focused): Test hợp đồng nhanh sau khi sửa tài liệu audit — pass (2026-12-07 15:05:57 +07:00)

## Decisions

- **trace-door** — Cửa hai chiều: chỉ sửa script audit chạy tay và tài liệu, một lần revert khôi phục toàn bộ; không công bố, không migration.
  - _Why:_ Pass 1 của pre-ready-risk; Full vì nhiều adapter và chỉ số, nguyên nhân chưa chắc ở Kiro và delegationRefLoaded.
- **no-version-bump** — Không bump version: scripts/audit không nằm trong gói phát hành, task không đổi hành vi CLI hay skill.
  - _Why:_ AGENTS.md chỉ yêu cầu bump cho thay đổi release-visible; người dùng có thể đổi quyết định khi duyệt plan.
- **version-bump-authorized** — Task này bump patch 2.41.8 và cập nhật CHANGELOG.md; task cli-error-hints sau đó bump 2.41.9. Mỗi task một commit.
  - _Why:_ Người dùng yêu cầu 2026-12-07: chạy hai task, mỗi task một commit không cần chờ xác nhận, có bump version; thay thế quyết định no-version-bump.
- **kiro-subagent-count** — Kiro: chỉ đếm sự kiện payload sub_agent_start là subagent; orchestrate_subagent không tạo sự kiện riêng.
  - _Why:_ orchestrate_subagent có thể đã sinh các sub_agent_start; đếm cả hai sẽ đếm đôi. Chưa kiểm được quan hệ, nên chọn cách đếm thấp.
- **review-2418** — Review (subagent haiku thu thập, model chính phân loại): sửa 4 điểm (compliance bỏ sự kiện session con, repo.mjs bỏ path rỗng, delegation regex không khớp tên dài hơn, trần file subagent) kèm test; ghi nhận đánh đổi .md là Bypass và bộ đếm chung của session con vào tài liệu.
  - _Why:_ Mỗi ứng viên được đối chiếu với mã trước khi sửa; không sửa điểm chỉ-là-tài-liệu bằng mã.

## Residual risks

- **r-kiro-shape** (medium) — Hình dạng payload Kiro chỉ do subagent báo cáo, chưa tự kiểm. Tripwire: fixture viết theo giả định không khớp transcript thật (audit thật vẫn ra 0 cho công cụ mới). Mitigation: đọc 2-3 transcript Kiro thật trước khi viết fixture và chạy lại audit thật ở cuối. Stop condition: sau Slice 3 chạy audit thật mà subagentPrompts của Kiro vẫn 0 thì replan.
- **r-numbers-shift** (low) — Số mới sau khi khử trùng và đọc subagent sẽ khác số cũ và dễ bị đọc nhầm là hành vi đổi. Tripwire: tài liệu hoặc báo cáo so số mới với số cũ không kèm cảnh báo. Mitigation: ac-11 ghi rõ không so trực tiếp. Stop condition: nếu cần so sánh thì chạy cả hai bộ đo trên cùng dữ liệu.
- **r-sub-ordering** (low) — Sự kiện session con của Claude luôn xếp sau sự kiện session chính nên không đo được thứ tự thật giữa hai bên. Tripwire: một chỉ số tuân thủ cần thứ tự theo thời gian của session con. Mitigation: chỉ số tuân thủ bỏ qua sự kiện con. Stop condition: nếu cần đo thứ tự thật thì thêm dấu thời gian vào sự kiện và replan.

## Evidence

- skipped (2026-12-07 14:49:42 +07:00): Task contract revised at persisted replan: Đo lại cho thấy 2688 tool_use trong record assistant đều có id duy nhất; 2250 bản lặp nằm ở record api-request*, mà adapter đã bỏ qua. Giả định khử trùng ban đầu sai, nên tiêu chí đổi thành test chốt hành vi hiện có.
- `chk-audit-adapters` — pass (2026-12-07 15:05:47 +07:00): pnpm exec vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-audit-gates` — pass (2026-12-07 15:05:57 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-07 15:07:50 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
