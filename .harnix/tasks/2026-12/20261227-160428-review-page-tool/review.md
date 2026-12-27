# harnix tool review-page duyệt plan và diff trên trình duyệt

- **ID:** 20261227-160428-review-page-tool
- **Mode:** full
- **Epic:** 20261227-160426-new-features-from-ecosystem
- **Status:** completed/finishing
- **Created:** 2026-12-27 16:04:28 +07:00
- **Updated:** 2026-12-27 17:10:27 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 2 | risk-low-use: medium, risk-render: medium |

## Goal

harnix tool review-page duyệt plan và diff trên trình duyệt

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/**`
- `package.json`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-review-page.mjs`
- `src/core/tools/page/**`
- `src/core/tools/registry.ts`
- `src/core/tools/review-page.ts`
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
| `scripts/exercise-review-page.mjs` | added | - |
| `scripts/page-browser.mjs` | added | - |
| `src/core/tools/page/changes.ts` | added | - |
| `src/core/tools/page/client.ts` | added | - |
| `src/core/tools/page/diff.ts` | added | - |
| `src/core/tools/page/markdown.ts` | added | - |
| `src/core/tools/page/mask.ts` | added | - |
| `src/core/tools/page/output.ts` | added | - |
| `src/core/tools/page/shell.ts` | added | - |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/review-page.ts` | added | - |
| `src/core/tools/situations.ts` | modified | +5 / -0 |
| `src/core/workflow/secret-scan.ts` | modified | +12 / -3 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/tools.md` | modified | +2 / -1 |
| `test/unit/core/tools/page/changes.test.ts` | added | - |
| `test/unit/core/tools/page/client.test.ts` | added | - |
| `test/unit/core/tools/page/diff.test.ts` | added | - |
| `test/unit/core/tools/page/markdown.test.ts` | added | - |
| `test/unit/core/tools/page/mask.test.ts` | added | - |
| `test/unit/core/tools/page/output.test.ts` | added | - |
| `test/unit/core/tools/page/shell.test.ts` | added | - |
| `test/unit/core/tools/review-page.test.ts` | added | - |
| `test/unit/core/tools/situations.test.ts` | modified | +2 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool review-page tạo một file HTML tự chứa có plan, PRD của task và diff kể cả file mới chưa theo dõi, xếp phần theo thứ tự cố định đã nêu
- [x] `ac-2` (met): File, dòng hoặc phần bị cắt vì giới hạn được nêu trên trang và trong trường cut của kết quả
- [x] `ac-3` (met): Nội dung chứa HTML, </script> hoặc liên kết javascript: hiện nguyên văn, không chạy được, và trang không gửi yêu cầu mạng nào
- [x] `ac-4` (met): Người xem ghi góp ý ở một tiêu đề và một dòng mã, bấm sao chép, và dán ra được Markdown nêu đúng vị trí cùng nội dung có dấu; tải lại trang góp ý vẫn còn
- [x] `ac-5` (met): Tool chỉ ghi dưới .harnix/tmp/, từ chối đường dẫn khác kể cả qua symlink hoặc junction, và secret trong diff bị che
- [x] `ac-6` (met): Tài liệu và hướng dẫn nêu đúng tool mới cùng danh sách tool được ghi file, và mọi ngân sách chữ giữ nguyên

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 17:10:06 +07:00)
- [x] `chk-review-page` (focused): Test đơn vị của bộ dựng Markdown, diff, giới hạn, che secret và nơi ghi — pass (2026-12-27 17:07:24 +07:00)
- [x] `chk-exercise-review-page` (focused): Exercise: mở trang do bản build tạo trong trình duyệt thật, góp ý, sao chép, dán, thử nội dung độc — pass (2026-12-27 17:07:21 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh của CLI, tài liệu và ngân sách chữ — pass (2026-12-27 17:07:37 +07:00)
- [x] `check-lint` (full): Kiểm tĩnh: lint — pass (2026-12-27 17:09:07 +07:00)
- [x] `check-typecheck` (full): Kiểm tĩnh: typecheck — pass (2026-12-27 17:07:27 +07:00)

## Decisions

- **static-file** — Trang là file tĩnh, góp ý được sao chép tay; không chạy server
  - _Why:_ Ranh giới của Harnix cấm daemon và server; Plannotator phù hợp hơn cho người cần góp ý tự gửi về agent
- **fixed-chapters** — Thứ tự phần là bảng dữ liệu theo loại file, không nhờ model
  - _Why:_ CLI không có model, và thứ tự cố định kiểm thử được
- **write-boundary** — review-page là tool thứ ba được ghi file, chỉ dưới .harnix/tmp/
  - _Why:_ Đổi một ranh giới đã ghi trong AGENTS.md nên cần người dùng duyệt cùng plan
- **page-own-mask** — Trang duyệt dùng bộ che riêng (page/mask.ts) thay cho redactText
  - _Why:_ Chạy thật cho thấy redactText che cả liên kết https, route đổi trong diff và kiểu như token: string, khiến người duyệt không thấy đúng thứ cần duyệt; bộ che riêng vẫn che secret và thư mục nhà

## Residual risks

- **risk-low-use** (medium) — Người dùng vẫn đọc .md và không mở trang. Tripwire: sau hai lần duyệt thật người dùng không dùng nút sao chép. Mitigation: làm trước compare-page để biết sớm. Stop condition: người dùng nói không cần thì bỏ compare-page
- **risk-render** (medium) — Bộ dựng Markdown nhỏ hiện sai plan thật. Tripwire: chạy trên mọi plan.md sẵn có của repo thấy mất chữ. Mitigation: test so chữ thuần trước và sau khi dựng. Stop condition: phải thêm thư viện thì hỏi người dùng

## Evidence

- `chk-exercise-review-page` — pass (2026-12-27 17:07:21 +07:00): node scripts/exercise-review-page.mjs — exit 0
- `chk-review-page` — pass (2026-12-27 17:07:24 +07:00): pnpm exec vitest run test/unit/core/tools/page test/unit/core/tools/review-page.test.ts — exit 0
- `check-typecheck` — pass (2026-12-27 17:07:27 +07:00): pnpm typecheck — exit 0
- `chk-gates` — pass (2026-12-27 17:07:37 +07:00): pnpm test:gates — exit 0
- `check-lint` — pass (2026-12-27 17:09:07 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-27 17:10:06 +07:00): pnpm test — exit 0
