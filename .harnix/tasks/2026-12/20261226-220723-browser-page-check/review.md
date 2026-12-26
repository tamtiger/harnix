# Tool kiểm trang web ở nhiều cỡ màn hình

- **ID:** 20261226-220723-browser-page-check
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** planning/planning
- **Created:** 2026-12-26 22:07:23 +07:00
- **Updated:** 2026-12-26 22:07:24 +07:00

**Verdict:** PENDING — 0/8 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/8 met or waived |
| Required checks | 0% | 0/6 passed |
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

## Acceptance criteria

- [ ] `ac-1` (pending): `harnix tool browser check <URL> --out <thư mục>` mở trang ở ba cỡ (1440x900, 1366x768, 390x844), lưu một ảnh mỗi cỡ và trả một JSON kết quả theo từng cỡ
- [ ] `ac-2` (pending): Trang có lỗi JavaScript, response từ 400 trở lên, ảnh hỏng đang hiển thị hoặc tràn ngang thì `check` thoát 1 và nêu cỡ màn hình cùng phần tử hoặc địa chỉ gây lỗi
- [ ] `ac-3` (pending): Trang không có lỗi nào ở trên thì thoát 0; ảnh ẩn, ảnh chưa cuộn tới có tải trễ và vùng cuộn ngang có chủ ý không bị báo
- [ ] `ac-4` (pending): `--viewport <rộng>x<cao>` lặp lại được để thay ba cỡ mặc định; giá trị sai bị từ chối kèm ví dụ dùng được
- [ ] `ac-5` (pending): `--until <bộ chọn CSS>` chờ phần tử hiện ra thay cho thời gian cố định; quá giờ thì thoát 1 và vẫn lưu ảnh lúc quá giờ
- [ ] `ac-6` (pending): Bốn lệnh `login`, `text`, `shot`, `eval` cho kết quả như bản trước; thư mục ảnh ngoài thư mục làm việc bị từ chối
- [ ] `ac-7` (pending): Guide UI và reference `web` nêu `browser check` cùng các quy tắc đo được: chữ chính vẫn thấy khi hiệu ứng chưa chạy, trang công cụ mở thẳng vào nội dung, transition nêu rõ thuộc tính
- [ ] `ac-8` (pending): `browser check` từ bản build chạy thật trên một trang lỗi và một trang sạch cho kết quả đúng ở cả ba cỡ

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-page` (focused): Lệnh browser check và các lệnh browser cũ — chưa chạy / not yet run
- [ ] `chk-guide` (focused): Guide và reference nêu đúng lệnh, trong trần token — chưa chạy / not yet run
- [ ] `chk-exercise` (focused): Exercise: chạy browser check từ bản build trên trang lỗi và trang sạch — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu TypeScript — chưa chạy / not yet run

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

_None recorded yet._
