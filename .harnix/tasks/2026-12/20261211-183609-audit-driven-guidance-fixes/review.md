# Sửa các điểm yếu từ audit: chặn cắt skill, đưa pre-ready-risk vào checklist, sửa mẫu số và thêm --correlate

- **ID:** 20261211-183609-audit-driven-guidance-fixes
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-11 18:36:09 +07:00
- **Updated:** 2026-12-11 19:14:11 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 5/5 passed |
| Residual risks | 2 | r-golden: medium, r-measure: low |

## Goal

Giảm tỷ lệ skill bị cắt bằng pipe, đưa pre-ready-risk tới đúng điểm dùng, làm số đo trigger đúng mẫu số và cho phép audit so sánh session có và không nạp reference, mà không thêm lệnh public.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `scripts/audit`
- `src/commands/pretool-hint.ts`
- `src/core/workflow/ready-review.ts`
- `test/unit/commands/pretool-hint.test.ts`
- `test/unit/core/workflow/ready-review.test.ts`
- `test/workflow/audit`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +7 / -3 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit-agent-usage.mjs` | modified | +2 / -1 |
| `scripts/audit/metrics/cli.mjs` | modified | +20 / -7 |
| `scripts/audit/metrics/correlate.mjs` | added | - |
| `scripts/audit/metrics/skills.mjs` | modified | +1 / -1 |
| `scripts/audit/run.mjs` | modified | +5 / -0 |
| `src/commands/pretool-hint.ts` | modified | +28 / -0 |
| `src/core/workflow/ready-review.ts` | modified | +1 / -1 |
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
| `test/unit/commands/pretool-hint.test.ts` | modified | +34 / -0 |
| `test/unit/core/workflow/ready-review.test.ts` | modified | +8 / -0 |
| `test/workflow/audit/correlate.test.ts` | added | - |
| `test/workflow/audit/metrics-accuracy.test.ts` | modified | +41 / -0 |
| `test/workflow/audit/metrics.test.ts` | modified | +1 / -1 |
| `test/workflow/audit/privacy.test.ts` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Hook PreToolUse của Claude in một dòng nhắc tĩnh, không chặn, khi lệnh Bash khớp harnix skill được nối qua pipe với head, tail hoặc sed, và im lặng với mọi lệnh khác
- [x] `ac-2` (met): reviewChecklist của workflow --transition ready/ready --dry-run cho task Full có một dòng nhắc nạp pre-ready-risk trước khi đóng băng, và số mục checklist trong tài liệu khớp
- [x] `ac-3` (met): docs/AGENT_USAGE_AUDIT.md nêu rõ mẫu số của triggers.ready-review và triggers.pre-ready-risk là lần ready/ready --reviewed (cờ chỉ task Full cần), và một test ghim rằng ready/ready không có --reviewed hoặc có --dry-run không được tính; truncatedLoads nhận cả sed như hook
- [x] `ac-4` (met): node scripts/audit-agent-usage.mjs --correlate in, cho từng reference MUST, số session có và không nạp nó cùng tổng lỗi, replanSaves trên mỗi finish và repeatedReads của mỗi nhóm, chỉ gồm số đếm, không có đường dẫn hay nội dung
- [x] `ac-5` (met): Lỗi loại other của audit được tách thành các loại đóng có tên, và loại other còn lại dưới 15% số lệnh lỗi trên fixture
- [x] `ac-6` (met): pnpm test:gates và toàn bộ suite xanh, không nâng trần token, catalog audit khớp

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-11 19:13:56 +07:00)
- [x] `chk-hook` (focused): Hook nhắc khi skill bị cắt bằng pipe — pass (2026-12-11 19:03:36 +07:00)
- [x] `chk-checklist` (focused): reviewChecklist có dòng pre-ready-risk — pass (2026-12-11 19:05:01 +07:00)
- [x] `chk-audit` (focused): Audit: mẫu số, --correlate, tách lỗi other — pass (2026-12-11 19:11:22 +07:00)
- [x] `chk-gates` (focused): Cổng hợp đồng nhanh — pass (2026-12-11 19:11:36 +07:00)

## Decisions

- **d-review** — Review nội tuyến diff code (hook, ready-review, audit): không finding. Hai điểm lệch: viết scripts/audit/metrics/correlate.mjs trước test của nó (test viết sau, vẫn kiểm nhóm loaded/notLoaded); ac-3 sửa qua replan vì --reviewed vốn chỉ dùng cho task Full. Chưa có reviewer độc lập.
  - _Why:_ Task nhỏ, đã qua gates và suite

## Residual risks

- **r-golden** (medium) — Thêm dòng checklist đổi golden và số mục đã ghi trong tài liệu (Mitigation: Chỉ cập nhật golden cho đúng chuỗi mới, rà mọi chỗ ghi 13 mục)
- **r-measure** (low) — Số truncatedLoads mới (có sed) không so trực tiếp với số cũ; hiệu quả của hint hook và dòng checklist chưa đo, cần chạy lại audit sau vài tuần dùng

## Evidence

- `chk-hook` — pass (2026-12-11 19:03:36 +07:00): pnpm vitest run test/unit/commands/pretool-hint.test.ts — exit 0
- `chk-checklist` — pass (2026-12-11 19:05:01 +07:00): pnpm vitest run test/unit/core/workflow/ready-review.test.ts — exit 0
- skipped (2026-12-11 19:05:21 +07:00): Task contract revised at persisted replan: Điều tra cho thấy --reviewed chỉ dùng cho task Full nên mẫu số vốn đã đúng; suy ra Full từ --mode full sẽ đếm thiếu task tiếp tục từ session trước. Sửa bằng tài liệu và test ghim, không đổi cách đếm.
- `chk-audit` — pass (2026-12-11 19:11:22 +07:00): pnpm vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-11 19:11:36 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-11 19:13:56 +07:00): pnpm test — exit 0
