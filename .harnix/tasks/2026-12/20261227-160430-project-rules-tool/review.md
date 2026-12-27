# harnix tool rules kiểm luật dự án

- **ID:** 20261227-160430-project-rules-tool
- **Mode:** full
- **Epic:** 20261227-160426-new-features-from-ecosystem
- **Status:** completed/finishing
- **Created:** 2026-12-27 16:04:30 +07:00
- **Updated:** 2026-12-27 17:56:04 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 3 | risk-false-positive: medium, risk-weak-demand: low, owed-research-inventory: low |

## Goal

harnix tool rules kiểm luật dự án

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/**`
- `package.json`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-rules.mjs`
- `src/core/rules/**`
- `src/core/stack/verify-plan.ts`
- `src/core/tools/registry.ts`
- `src/core/tools/rules.ts`
- `src/core/tools/situations.ts`
- `src/core/workflow/**`
- `src/skills/**`
- `test/**`

## Relevant specs

- `.harnix/spec/guides/common.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -11 |
| `README.md` | modified | +3 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +33 / -0 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-rules.mjs` | added | - |
| `src/core/rules/check.ts` | added | - |
| `src/core/rules/imports.ts` | added | - |
| `src/core/rules/mask-javascript.ts` | added | - |
| `src/core/rules/mask-token.ts` | added | - |
| `src/core/rules/mask.ts` | added | - |
| `src/core/rules/schema.ts` | added | - |
| `src/core/stack/changed-files.ts` | added | - |
| `src/core/stack/verify-plan.ts` | modified | +6 / -27 |
| `src/core/tools/page/changes.ts` | modified | +38 / -16 |
| `src/core/tools/page/diff.ts` | modified | +3 / -4 |
| `src/core/tools/page/markdown.ts` | modified | +37 / -12 |
| `src/core/tools/page/mask.ts` | modified | +25 / -7 |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/review-page.ts` | modified | +3 / -3 |
| `src/core/tools/rules.ts` | added | - |
| `src/core/tools/situations.ts` | modified | +5 / -0 |
| `src/core/workflow/check-output.ts` | modified | +2 / -1 |
| `src/core/workflow/project-rules-advisory.ts` | added | - |
| `src/core/workflow/transition-advisories.ts` | modified | +3 / -1 |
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
| `src/skills/harnix-verify/references/tools.md` | modified | +1 / -0 |
| `test/unit/core/rules/check.test.ts` | added | - |
| `test/unit/core/rules/imports.test.ts` | added | - |
| `test/unit/core/rules/mask-javascript.test.ts` | added | - |
| `test/unit/core/rules/mask-token.test.ts` | added | - |
| `test/unit/core/rules/mask.test.ts` | added | - |
| `test/unit/core/rules/schema.test.ts` | added | - |
| `test/unit/core/stack/changed-files.test.ts` | added | - |

_(9 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): File .harnix/spec/rules.yaml sai schema bị từ chối với mã thoát 2 và nêu luật cùng trường sai; thiếu file thì lệnh nêu mẫu tối thiểu và không tự tạo file
- [x] `ac-2` (met): Luật forbidImport báo đúng file và dòng của import bị cấm trong JavaScript, TypeScript, C#, Python và PHP, kể cả file có hơn 32 import
- [x] `ac-3` (met): Lệnh thoát 1 khi có vi phạm, khi có file không đọc được, ngôn ngữ chưa hỗ trợ hoặc vượt giới hạn, và chỉ thoát 0 khi đã kiểm hết mà sạch
- [x] `ac-4` (met): Khi file luật tồn tại, harnix verify-plan nêu lệnh kiểm luật và bước ready nhắc nếu task chưa có check chạy lệnh đó; khi không có file, hai kết quả giống hệt trước đây
- [x] `ac-5` (met): Trên bản build, một dự án C# và một dự án TypeScript đi từ sạch sang vi phạm rồi sạch lại đúng như mong đợi, và chạy ba luật trên repo này dưới 10 giây không báo nhầm
- [x] `ac-6` (met): Tài liệu mô tả đúng schema file luật và quyền sở hữu của người dùng, và mọi ngân sách chữ giữ nguyên

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 17:55:49 +07:00)
- [x] `chk-rules` (focused): Test đơn vị của schema, bộ đọc import, bộ kiểm, verify-plan và advisory — pass (2026-12-27 17:52:49 +07:00)
- [x] `chk-exercise-rules` (focused): Exercise: chạy bản build trên fixture C#, TypeScript và danh sách file của repo này — pass (2026-12-27 17:54:41 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh của CLI, tài liệu và ngân sách chữ — pass (2026-12-27 17:53:05 +07:00)
- [x] `check-lint` (full): Kiểm tĩnh: lint — pass (2026-12-27 17:54:58 +07:00)
- [x] `check-typecheck` (full): Kiểm tĩnh: typecheck — pass (2026-12-27 17:53:02 +07:00)

## Decisions

- **data-only-rules** — File luật chỉ là dữ liệu: không mã thực thi, không regex
  - _Why:_ Archgate chạy file .rules.ts; với Harnix điều đó nghĩa là chạy mã của repo lạ, còn regex của repo lạ có thể làm treo máy
- **own-import-reader** — Viết bộ đọc import riêng thay vì dùng bản đồ repo
  - _Why:_ Bản đồ repo giữ tối đa 32 import mỗi file, không có số dòng và ghép tên gói theo đuôi đường dẫn nên bỏ sót im lặng
- **packaged-tool** — Làm thành harnix tool rules thay vì lệnh harnix rules như đề xuất ban đầu
  - _Why:_ Dùng lại khung tham số, trợ giúp và gợi ý của tool đóng gói, không thêm lệnh công khai cấp cao
- **rules-unmatched-fail** — Luật không khớp file nào làm lần kiểm toàn dự án không đạt (unmatchedRules)
  - _Why:_ Gõ sai glob sẽ thành luật không kiểm gì mà vẫn báo sạch

## Residual risks

- **risk-false-positive** (medium) — Báo nhầm làm người dùng tắt luật. Tripwire: ba luật trên repo này báo nhầm một chỗ. Mitigation: except theo glob và bảng dữ liệu theo ngôn ngữ. Stop condition: phải phân tích cú pháp đầy đủ mới đúng thì thu hẹp ngôn ngữ
- **risk-weak-demand** (low) — Nhu cầu yếu nhất trong bốn tính năng: Archgate có 79 sao và ESLint đã phủ một phần JS/TS. Tripwire: không repo nào của người dùng tạo rules.yaml sau một tháng. Mitigation: làm cuối epic. Stop condition: người dùng thấy ba phần đầu đã đủ
- **owed-research-inventory** (low) — Còn nợ: xin người dùng cho thêm vào harnix-research câu nhắc liệt kê đủ tính năng của các tool khác trước rồi mới lọc

## Evidence

- `chk-rules` — pass (2026-12-27 17:52:49 +07:00): pnpm exec vitest run test/unit/core/rules test/unit/core/tools/rules.test.ts test/unit/core/workflow/project-rules-advisory.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-exercise-rules` — pass (2026-12-27 17:54:41 +07:00): node scripts/exercise-rules.mjs — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-27 17:53:02 +07:00): pnpm typecheck — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-27 17:53:05 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-27 17:54:58 +07:00): pnpm lint — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-27 17:55:49 +07:00): pnpm test — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
