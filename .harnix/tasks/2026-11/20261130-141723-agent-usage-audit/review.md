# Audit đo cách agent dùng Harnix (v2.41.1)

- **ID:** 20261130-141723-agent-usage-audit
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-11-30 14:17:23 +07:00
- **Updated:** 2026-11-30 14:48:10 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 5 | r-format-drift: medium, r-privacy-leak: high, r-misleading-metrics: medium, r-catalog-drift: low, r-brownfield-trigger-coarse: low |

## Goal

Mở rộng script audit chỉ đọc, cục bộ, để đo cách các agent thực sự dùng mọi tính năng Harnix, có mẫu số đúng, tổng hợp được theo thời gian và không lộ đường dẫn hay nội dung.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `package.json`
- `scripts/audit-agent-usage.mjs`
- `scripts/audit-skill-usage.mjs`
- `scripts/audit/**`
- `test/README.md`
- `test/workflow/audit/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.
- [`design.md`](./design.md) — architecture/interface decisions.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -0 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | added | - |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit-agent-usage.mjs` | added | - |
| `scripts/audit-skill-usage.mjs` | modified | +5 / -245 |
| `scripts/audit/adapters/antigravity.mjs` | added | - |
| `scripts/audit/adapters/claude.mjs` | added | - |
| `scripts/audit/adapters/codex.mjs` | added | - |
| `scripts/audit/adapters/kiro.mjs` | added | - |
| `scripts/audit/agents.mjs` | added | - |
| `scripts/audit/catalog.mjs` | added | - |
| `scripts/audit/common.mjs` | added | - |
| `scripts/audit/metrics.mjs` | added | - |
| `scripts/audit/metrics/advisory.mjs` | added | - |
| `scripts/audit/metrics/cli.mjs` | added | - |
| `scripts/audit/metrics/compliance.mjs` | added | - |
| `scripts/audit/metrics/navigation.mjs` | added | - |
| `scripts/audit/metrics/repo.mjs` | added | - |
| `scripts/audit/metrics/skills.mjs` | added | - |
| `scripts/audit/metrics/tokens.mjs` | added | - |
| `scripts/audit/rates.mjs` | added | - |
| `scripts/audit/report.mjs` | added | - |
| `scripts/audit/run.mjs` | added | - |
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
| `test/README.md` | modified | +1 / -1 |
| `test/support/audit-fixtures.ts` | added | - |
| `test/support/audit-modules.ts` | added | - |
| `test/workflow/audit-skill-usage.test.ts` | deleted | +0 / -216 |
| `test/workflow/audit/adapters.test.ts` | added | - |
| `test/workflow/audit/catalog-drift.test.ts` | added | - |
| `test/workflow/audit/metrics.test.ts` | added | - |
| `test/workflow/audit/privacy.test.ts` | added | - |
| `test/workflow/audit/report.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Mỗi agent (claude, antigravity, kiro, codex) có adapter riêng trong scripts/audit/adapters, cùng dạng sự kiện gồm lệnh, sửa file, kết quả công cụ và thứ tự; script đổi tên thành scripts/audit-agent-usage.mjs, tên cũ còn như lời chuyển tiếp; đầu ra một dòng JSON có schemaVersion, sampleSize và confidence.
- [x] `ac-2` (met): Danh mục tính năng scripts/audit/catalog.mjs phủ mọi action của WORKFLOW_ACTIONS, mọi skill, reference và lệnh công khai kèm mức đo Đ/R/M/K; một test lỗi khi thêm cờ, skill hay reference mà quên danh mục.
- [x] `ac-3` (met): Chỉ số tuân thủ và dùng CLI: lọc phiên theo repo có .harnix/config.yaml, tỷ lệ sửa code có preflight, có task, có review, tỷ lệ lệnh harnix lỗi theo loại lỗi từ danh sách đóng, lệnh/skill/cờ lỗi thời, dùng --brief và --inspect.
- [x] `ac-4` (met): Chỉ số điều hướng và skill: repo-map so với grep kiểu symbol, đọc lại cùng file, nạp reference MUST đúng điều kiện kích hoạt, nạp skill trước hay sau khi sửa, token từ kết quả công cụ, theo dõi advisory ghi rõ là heuristic.
- [x] `ac-5` (met): Tổng hợp: --since, --repo-only, --compare <file> (chỉ đọc, script không ghi file), --format json|markdown; mọi tỷ lệ kèm mẫu số.
- [x] `ac-6` (met): Riêng tư: đầu ra không chứa đường dẫn, cwd, nội dung lệnh hay thông điệp thô; thông điệp lỗi ánh xạ về mã loại lỗi, không khớp là other; test đầu vào có secret giả khẳng định đầu ra sạch.
- [x] `ac-7` (met): Tài liệu docs/AGENT_USAGE_AUDIT.md với quy tắc từ số liệu đến cải tiến, AGENTS.md, README.md, test/README.md đồng bộ; phiên bản gói 2.41.1 và CHANGELOG.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 14:48:08 +07:00)
- [x] `chk-audit-adapters` (focused): adapter và hợp đồng đầu ra — pass (2026-11-30 14:45:53 +07:00)
- [x] `chk-audit-catalog` (focused): danh mục chống lệch — pass (2026-11-30 14:45:51 +07:00)
- [x] `chk-audit-metrics` (focused): các chỉ số — pass (2026-11-30 14:45:49 +07:00)
- [x] `chk-audit-report` (focused): tổng hợp và so sánh — pass (2026-11-30 14:45:47 +07:00)
- [x] `chk-audit-privacy` (focused): riêng tư của đầu ra — pass (2026-11-30 14:45:46 +07:00)
- [x] `chk-audit-gates` (focused): cổng hợp đồng và tài liệu — pass (2026-11-30 14:46:04 +07:00)
- [x] `chk-exercise-audit-run` (focused): exercise: chạy thật script audit trên máy này, thoát 0 và in đúng một dòng — pass (2026-11-30 14:45:43 +07:00)

## Decisions

- **trace-door** — Cửa hai chiều: chỉ đụng scripts, test và tài liệu, một lần revert khôi phục toàn bộ; chọn Full vì có yêu cầu riêng tư và nhiều mô-đun.
  - _Why:_ Kết quả pass 1 của pre-ready-risk
- **d-script-not-command** — Giữ là script trong scripts/, không thêm lệnh harnix; đổi tên thành audit-agent-usage.mjs; một task thay cho epic; bump 2.41.1.
  - _Why:_ Người dùng quyết định ngày 2026-11-30; transcript là dữ liệu riêng của agent khác nên không đưa vào bề mặt công khai.
- **d-read-cwd-and-results** — Cho đọc cwd và kết quả công cụ để phân loại tại chỗ; không bao giờ in hay giữ chuỗi thô.
  - _Why:_ Người dùng cho phép ngày 2026-11-30; mẫu số đúng và tỷ lệ lỗi cần hai nguồn này.
- **d-review-privacy-fixes** — Review tự rà soát tìm hai chỗ lộ dữ liệu: khóa referenceLoads lấy chủ đề từ lệnh không lọc theo danh mục, và --compare in lại giá trị tùy ý của file cũ. Đã viết test đỏ trong privacy.test.ts rồi sửa: chỉ đếm theo tên khi chủ đề nằm trong danh mục, và giá trị từ file so sánh chỉ nhận số hữu hạn.
  - _Why:_ Mọi chuỗi đưa vào đầu ra phải đi qua danh mục hoặc danh sách đóng; test bắt cả hai chiều rò rỉ.

## Residual risks

- **r-format-drift** (medium) — Định dạng transcript của agent đổi hoặc kết quả công cụ khó ghép (Antigravity), làm chỉ số sai. Tripwire: unparsedLines vượt 5% số dòng hoặc không ghép được kết quả. Stop: nếu không ghép được kết quả ở hai trong ba agent thì giới hạn chỉ số loại R vào Claude và Kiro và replan. (Mitigation: adapter bỏ qua dòng lạ, báo unparsedLines, hạ confidence)
- **r-privacy-leak** (high) — Đầu ra lộ đường dẫn, secret hoặc thông điệp thô từ kết quả công cụ. Tripwire: privacy.test.ts đỏ hoặc lần chạy thật in chuỗi tuyệt đối. Stop: không phát hành cho tới khi test xanh và quét đầu ra lần chạy thật sạch. (Mitigation: ánh xạ về danh sách đóng, test secret giả, quét đầu ra thật)
- **r-misleading-metrics** (medium) — Chỉ số heuristic (theo dõi advisory, đọc lại file) bị hiểu là nhân quả. Tripwire: một ngưỡng quyết định dựa vào chỉ số confidence low. Stop: cải tiến chỉ được chốt từ chỉ số confidence cao hoặc trung bình. (Mitigation: ghi confidence và mẫu số cạnh mọi tỷ lệ; tài liệu nói rõ giới hạn)
- **r-catalog-drift** (low) — Danh mục tính năng lệch khi thêm cờ hoặc skill mới. Tripwire: catalog-drift.test.ts đỏ. Stop: thêm mục trước khi merge. (Mitigation: test chống lệch)
- **r-brownfield-trigger-coarse** (low) — Chỉ số triggers.brownfield tính ở mọi lần sửa file sản phẩm đầu tiên kể cả tạo file mới nên thấp hơn thực tế; lần chạy đầu cho 0/27, 0/17, 0/32. Chưa nên chốt cải tiến từ chỉ số này trước khi tách sửa file có sẵn khỏi tạo file mới. (Mitigation: ghi giới hạn này ở docs/AGENT_USAGE_AUDIT.md; task audit-driven-improvements chỉ dùng chỉ số confidence cao hoặc trung bình)

## Evidence

- `chk-audit-adapters` — pass (2026-11-30 14:45:53 +07:00): pnpm vitest run test/workflow/audit/adapters.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-audit-catalog` — pass (2026-11-30 14:45:51 +07:00): pnpm vitest run test/workflow/audit/catalog-drift.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-audit-metrics` — pass (2026-11-30 14:45:49 +07:00): pnpm vitest run test/workflow/audit/metrics.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-audit-report` — pass (2026-11-30 14:45:47 +07:00): pnpm vitest run test/workflow/audit/report.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-audit-privacy` — pass (2026-11-30 14:45:46 +07:00): pnpm vitest run test/workflow/audit/privacy.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-exercise-audit-run` — pass (2026-11-30 14:45:43 +07:00): node scripts/audit-agent-usage.mjs --repo-only --limit 5 — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-audit-gates` — pass (2026-11-30 14:46:04 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-11-30 14:48:08 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
