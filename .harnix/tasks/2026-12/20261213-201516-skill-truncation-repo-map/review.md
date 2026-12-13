# Đo đúng skill bị cắt đuôi và nhắc repo-map ở chỗ còn im lặng

- **ID:** 20261213-201516-skill-truncation-repo-map
- **Mode:** full
- **Epic:** 20261213-201514-agent-experience-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-13 20:15:16 +07:00
- **Updated:** 2026-12-13 22:37:57 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-baseline-shift: medium, r-hook-noise: low |

## Goal

Audit chỉ tính một lần nạp skill là bị cắt khi kết quả thiếu dòng '-- end of skill --' (số hiện tại 84% đếm cả khi đầu ra vẫn đủ), hook nhắc repo-map phủ thêm git grep, và hai danh sách lệnh cắt của hook và audit không lệch nhau.

## Relevant paths

- `docs/AGENT_USAGE_AUDIT.md`
- `scripts/audit/metrics/cli.mjs`
- `scripts/audit/metrics/skills.mjs`
- `scripts/audit/rates.mjs`
- `src/commands/pretool-hint.ts`
- `test/unit/commands/pretool-hint.test.ts`
- `test/workflow/audit/metrics.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/metrics/skills.mjs` | modified | +32 / -3 |
| `src/commands/pretool-hint.ts` | modified | +9 / -1 |
| `src/commands/workflow-flag-owners.ts` | modified | +4 / -0 |
| `src/commands/workflow-flags.ts` | modified | +7 / -4 |
| `src/core/verification/input-digest.ts` | modified | +4 / -1 |
| `src/core/workflow/plan-check-notice.ts` | added | - |
| `src/core/workflow/preflight.ts` | modified | +7 / -0 |
| `src/core/workflow/remove-check.ts` | modified | +4 / -1 |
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
| `test/integration/commands/workflow-flag-owners.test.ts` | added | - |
| `test/integration/commands/workflow-handlers.test.ts` | modified | +5 / -1 |
| `test/unit/commands/pretool-hint.test.ts` | modified | +16 / -1 |
| `test/unit/core/workflow/evidence-flags.test.ts` | modified | +13 / -0 |
| `test/unit/core/workflow/plan-check-notice.test.ts` | added | - |
| `test/workflow/audit/metrics-accuracy.test.ts` | modified | +3 / -1 |
| `test/workflow/audit/metrics.test.ts` | modified | +2 / -1 |
| `test/workflow/audit/skill-cut.test.ts` | added | - |
| `test/workflow/behavior-snapshot.golden.json` | modified | +3 / -2 |
| `test/workflow/preflight-await-hint.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Với một lần nạp 'harnix skill <tên> --raw' có kết quả đọc được, counters.truncatedLoads chỉ tăng khi kết quả không chứa dòng '-- end of skill --'; một lần nạp có pipe vào head mà kết quả vẫn kết thúc bằng dòng đó không được tính là bị cắt, và một lần nạp không có kết quả đọc được tăng counters.cutPipeLoads (số lần thấy pipe) chứ không tăng truncatedLoads.
- [x] `ac-2` (met): Một test đọc danh sách lệnh cắt ('head', 'tail', 'sed', 'Select-Object', 'more' không phân biệt hoa thường) từ scripts/audit/metrics/skills.mjs và từ src/commands/pretool-hint.ts và thất bại khi hai danh sách khác nhau; audit đếm 'select-object' viết thường là một lần cắt.
- [x] `ac-3` (met): Hook PreToolUse (nền tảng claude) in một dòng nhắc 'harnix repo-map --refs' khi lệnh Bash là 'git grep <một định danh>' (≥3 ký tự, như 'rg'), và im lặng với 'git grep' nhiều từ, regex hoặc ngoài dự án Harnix đã khởi tạo; exit code 0 và không chạy tiến trình nào.
- [x] `ac-4` (met): docs/AGENT_USAGE_AUDIT.md nêu định nghĩa mới của truncatedLoads và cutPipeLoads, và ghi rằng số truncatedLoads của báo cáo trước 2.46.0-dev.2 (như 84%) đếm cả pipe vào head mà đầu ra vẫn đủ nên không so trực tiếp được; test docs của dự án vẫn xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-13 22:36:38 +07:00)
- [x] `chk-audit-skill` (focused): Test audit (metrics, skills, report) và hook PreToolUse — pass (2026-12-13 22:31:45 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh (CLI, tài liệu, golden, ngân sách token) — pass (2026-12-13 22:32:07 +07:00)
- [x] `check-static` (full): Lint (prettier và eslint) trên mã và test — pass (2026-12-13 22:37:32 +07:00)

## Decisions

- **d-no-shorten** — Không rút gọn skill và không thêm tiêu đề kích thước ở đầu đầu ra 'harnix skill --raw' ở member này.
  - _Why:_ Đo thực tế 4 skill chính chỉ 4.880 đến 7.656 ký tự (harnix-implement lớn nhất) nên 'head -c 9000' không cắt chúng; chỉ 'head' trần (10 dòng) cắt thật. Mất mát thật chưa đo đúng (audit đếm 84% cả khi đầu ra đủ), nên đo lại trước khi đổi skill; ngân sách token harnix-plan đã chạm trần 1700.
- **trace-door** — Cửa hai chiều: git revert khôi phục toàn bộ; Full vì chạm hook PreToolUse (bề mặt CLI) và định nghĩa số đo audit.
  - _Why:_ Không đổi schema, dữ liệu đã lưu hay mã thoát.
- **trace-audit-after** — Đo lại sau 2.46.0-dev.2 (--repo-only --since 2026-12-10, Claude): truncatedLoads 48/124 = 38,7% (Wilson 30,6% đến 47,5%), cutPipeLoads 0; số cũ 84% đếm cả pipe mà đầu ra vẫn đủ nên không so được.
  - _Why:_ Ghi số đo mới làm mốc, không phải kết luận về hiệu quả.

## Residual risks

- **r-baseline-shift** (medium) — Tripwire: truncatedLoads sau thay đổi thấp hơn nhiều so với 84% của báo cáo cũ. Mitigation: ghi trong docs rằng hai số không so được và lưu một báo cáo mốc mới sau khi release. Stop condition: nếu kết quả tool_result của Claude không giữ dòng cuối của đầu ra (bị cắt bởi chính tool) thì định nghĩa dựa trên marker không đáng tin và phải replan.
- **r-hook-noise** (low) — Tripwire: nhắc repo-map cho 'git grep' xuất hiện ở lệnh đã đúng (đã dùng repo-map) hoặc cho chuỗi không phải symbol. Mitigation: dùng cùng quy tắc SYMBOL (>=3 ký tự, một định danh) như rg, test im lặng cho nhiều từ và regex. Stop condition: advisoryFollowed không tăng sau vài chục session thì bỏ nhánh git grep.

## Evidence

- `chk-audit-skill` — pass (2026-12-13 22:31:45 +07:00): pnpm vitest run test/workflow/audit test/unit/commands/pretool-hint.test.ts — exit 0
- `chk-gates` — pass (2026-12-13 22:32:07 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-13 22:36:38 +07:00): pnpm test — exit 0
- `check-static` — pass (2026-12-13 22:37:32 +07:00): pnpm lint — exit 0
