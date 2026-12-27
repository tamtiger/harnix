# harnix tool compare-page chọn phương án giao diện

- **ID:** 20261227-160429-compare-page-tool
- **Mode:** full
- **Epic:** 20261227-160426-new-features-from-ecosystem
- **Status:** completed/finishing
- **Created:** 2026-12-27 16:04:29 +07:00
- **Updated:** 2026-12-27 17:22:21 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 1 | risk-blank-mockup: medium |

## Goal

harnix tool compare-page chọn phương án giao diện

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/**`
- `package.json`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-compare-page.mjs`
- `src/core/tools/compare-page.ts`
- `src/core/tools/page/**`
- `src/core/tools/registry.ts`
- `src/core/tools/situations.ts`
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
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +3 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-compare-page.mjs` | added | - |
| `src/core/tools/compare-page.ts` | added | - |
| `src/core/tools/page/client.ts` | modified | +57 / -0 |
| `src/core/tools/page/mockup.ts` | added | - |
| `src/core/tools/page/output.ts` | modified | +13 / -0 |
| `src/core/tools/page/shell.ts` | modified | +19 / -0 |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/review-page.ts` | modified | +2 / -14 |
| `src/core/tools/situations.ts` | modified | +5 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/grilling.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/tools.md` | modified | +2 / -1 |
| `test/unit/core/tools/compare-page.test.ts` | added | - |
| `test/unit/core/tools/page/mockup.test.ts` | added | - |
| `test/unit/core/tools/situations.test.ts` | modified | +2 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool compare-page tạo một trang HTML hiện 2 đến 4 phương án cạnh nhau từ file HTML hoặc ảnh, đổi được giữa khung máy tính và điện thoại
- [x] `ac-2` (met): Số phương án ngoài 2 đến 4, tên trùng, file thiếu, ngoài thư mục làm việc, sai loại hoặc quá cỡ bị từ chối kèm gợi ý sửa và không ghi file nào
- [x] `ac-3` (met): Kết quả nêu trong blocked mọi script và tài nguyên mạng của từng phương án sẽ không hiển thị
- [x] `ac-4` (met): Người xem chọn một phương án, ghi chú, bấm sao chép và dán ra đúng tên phương án cùng ghi chú; bản mẫu có script không đổi được trang ngoài và không gửi yêu cầu mạng
- [x] `ac-5` (met): Hướng dẫn nêu tool chỉ dùng khi người dùng muốn xem phương án, và mọi ngân sách chữ giữ nguyên

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 17:22:04 +07:00)
- [x] `chk-compare-page` (focused): Test đơn vị của đầu vào, dò tài nguyên bị chặn và trang so sánh — pass (2026-12-27 17:19:19 +07:00)
- [x] `chk-exercise-compare-page` (focused): Exercise: mở trang so sánh trong trình duyệt thật, chọn, sao chép, thử bản mẫu độc có đối chứng — pass (2026-12-27 17:19:20 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh của CLI, tài liệu và ngân sách chữ — pass (2026-12-27 17:19:32 +07:00)
- [x] `check-lint` (full): Kiểm tĩnh: lint — pass (2026-12-27 17:21:20 +07:00)
- [x] `check-typecheck` (full): Kiểm tĩnh: typecheck — pass (2026-12-27 17:19:31 +07:00)

## Decisions

- **opt-in** — Chỉ dùng khi người dùng muốn xem phương án
  - _Why:_ Superpowers có yêu cầu cách tắt tính năng tương tự (issue 892) và 40 lượt đồng tình phàn nàn việc hỏi ép (issue 2530)
- **no-script** — Bản mẫu không được chạy script
  - _Why:_ Khung sandbox không cấp quyền là ranh giới đã thử thật; nới ra là mở đường cho nội dung lạ tác động trang

## Residual risks

- **risk-blank-mockup** (medium) — Bản mẫu dùng CDN hoặc script nên hiện trống. Tripwire: blocked khác rỗng. Mitigation: nêu định dạng tự chứa trong --help. Stop condition: phần lớn bản mẫu thật cần script thì quay lại plan

## Evidence

- `chk-compare-page` — pass (2026-12-27 17:19:19 +07:00): pnpm exec vitest run test/unit/core/tools/compare-page.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-compare-page` — pass (2026-12-27 17:19:20 +07:00): node scripts/exercise-compare-page.mjs — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-27 17:19:31 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-27 17:19:32 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-27 17:21:20 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-27 17:22:04 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
