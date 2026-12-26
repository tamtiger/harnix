# Tool kiểm trang web ở nhiều cỡ màn hình

- **ID:** 20261226-220723-browser-page-check
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** completed/finishing
- **Created:** 2026-12-26 22:07:23 +07:00
- **Updated:** 2026-12-26 23:00:37 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 1 | r-false-overflow: medium |

## Goal

Tool kiểm trang web ở nhiều cỡ màn hình

## Relevant paths

- `docs/HARNESS_RESEARCH.md`
- `docs/UPSTREAM_MAPPING.md`
- `src/core/tools/browser.ts`
- `src/guides/topics/ui-ux.md`
- `src/skills/harnix-exercise/references/web.md`
- `src/tools-scripts/browser.mjs`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -1 |
| `docs/HARNESS_RESEARCH.md` | modified | +4 / -0 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +9 / -0 |
| `package.json` | modified | +1 / -1 |
| `src/core/tools/browser.ts` | modified | +27 / -7 |
| `src/guides/topics/ui-ux.md` | modified | +5 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/references/web.md` | modified | +1 / -1 |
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
| `src/skills/harnix-verify/references/tools.md` | modified | +1 / -1 |
| `src/tools-scripts/browser.mjs` | modified | +31 / -3 |
| `src/tools-scripts/page-check.mjs` | added | - |
| `test/support/skill-reference-audit.ts` | modified | +10 / -1 |
| `test/unit/core/tools/browser.test.ts` | modified | +142 / -1 |
| `test/workflow/skill-reference-audit.test.ts` | modified | +7 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix tool browser check <URL> --out <thư mục>` mở trang ở ba cỡ (1440x900, 1366x768, 390x844), lưu một ảnh mỗi cỡ và trả một JSON kết quả theo từng cỡ
- [x] `ac-2` (met): Trang có lỗi JavaScript, response từ 400 trở lên, ảnh hỏng đang hiển thị hoặc tràn ngang thì `check` thoát 1 và nêu cỡ màn hình cùng phần tử hoặc địa chỉ gây lỗi
- [x] `ac-3` (met): Trang không có lỗi nào ở trên thì thoát 0; ảnh ẩn, ảnh chưa cuộn tới có tải trễ và vùng cuộn ngang có chủ ý không bị báo
- [x] `ac-4` (met): `--viewport <rộng>x<cao>` lặp lại được để thay ba cỡ mặc định; giá trị sai bị từ chối kèm ví dụ dùng được
- [x] `ac-5` (met): `--until <bộ chọn CSS>` chờ phần tử hiện ra thay cho thời gian cố định; quá giờ thì thoát 1 và vẫn lưu ảnh lúc quá giờ
- [x] `ac-6` (met): Bốn lệnh `login`, `text`, `shot`, `eval` cho kết quả như bản trước; thư mục ảnh ngoài thư mục làm việc bị từ chối
- [x] `ac-7` (met): Guide UI và reference `web` nêu `browser check` cùng các quy tắc đo được: chữ chính vẫn thấy khi hiệu ứng chưa chạy, trang công cụ mở thẳng vào nội dung, transition nêu rõ thuộc tính
- [x] `ac-8` (met): `browser check` từ bản build chạy thật trên một trang lỗi và một trang sạch cho kết quả đúng ở cả ba cỡ

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 22:57:49 +07:00)
- [x] `chk-page` (focused): Lệnh browser check và các lệnh browser cũ — pass (2026-12-26 22:53:21 +07:00)
- [x] `chk-guide` (focused): Guide và reference nêu đúng lệnh, trong trần token — pass (2026-12-26 22:53:54 +07:00)
- [x] `chk-exercise` (focused): Exercise: chạy browser check từ bản build trên trang lỗi và trang sạch — pass (2026-12-26 22:48:04 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-26 22:59:29 +07:00)
- [x] `chk-types` (full): Kiểm kiểu TypeScript — pass (2026-12-26 22:59:53 +07:00)

## Decisions

- **d-extend-browser** — Thêm lệnh con `check` vào `browser` thay vì tool mới
  - _Why:_ Dùng lại phần mở trình duyệt, phiên đăng nhập và che dữ liệu; danh mục tool không dài thêm
- **d-no-contrast** — Chưa đo độ tương phản trên ảnh chụp
  - _Why:_ Cách của demolab cần thư viện `sharp` và ngưỡng chưa được kiểm ở dự án thường; axe-core đã lo nền một màu
- **d-rewrite** — Viết lại ý tưởng, không chép mã hay văn bản của demolab
  - _Why:_ Nguồn dùng Apache-2.0; ghi nguồn trong tài liệu upstream

## Residual risks

- **r-false-overflow** (medium) — Báo nhầm tràn ngang ở bảng hoặc băng chuyền cuộn ngang. Dấu hiệu: fixture trang sạch bị báo. Giảm thiểu: chỉ xét tràn của cả trang. Dừng: nếu vẫn báo nhầm thì hạ thành cảnh báo

## Evidence

- `chk-exercise` — pass (2026-12-26 22:48:04 +07:00): mode: full; browser check từ bản build với Chrome thật: trang lỗi thoát 1 ở cả ba cỡ (404, ảnh hỏng), cỡ 390x844 thêm lỗi JavaScript và tràn ngang nêu đúng span#deep; trang sạch có ảnh ẩn, ảnh tải trễ, bảng cuộn thoát 0 ở cả ba cỡ; text, shot, eval chạy như cũ
- `chk-page` — pass (2026-12-26 22:53:21 +07:00): pnpm exec vitest run test/unit/core/tools — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-guide` — pass (2026-12-26 22:53:54 +07:00): pnpm exec vitest run test/workflow — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-26 22:57:49 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-26 22:59:29 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-26 22:59:53 +07:00): pnpm typecheck — exit 0
