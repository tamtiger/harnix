# Tool chứng minh test bắt được lỗi trên bản sao cô lập

- **ID:** 20261226-182033-prove-test-catches-fault
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** planning/planning
- **Created:** 2026-12-26 18:20:33 +07:00
- **Updated:** 2026-12-26 18:21:53 +07:00

**Verdict:** PENDING — 0/7 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/7 met or waived |
| Required checks | 0% | 0/4 passed |
| Residual risks | 2 | r-copy-cost: medium, r-link-delete: high |

## Goal

Tool chứng minh test bắt được lỗi trên bản sao cô lập

## Relevant paths

- `AGENTS.md`
- `src/core/tools/registry.ts`
- `src/core/tools/safety.ts`
- `src/core/tools/types.ts`
- `src/skills/harnix-implement/SKILL.md`
- `src/skills/harnix-review/SKILL.md`
- `src/skills/harnix-verify/references/tools.md`
- `src/utils/tool-process.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): `harnix tool prove-test --revert <file> -- <lệnh test>` chạy lệnh trên bản sao mà `<file>` ở nội dung của HEAD, và trả `caught: true` khi test đỏ, `caught: false` khi test vẫn xanh
- [ ] `ac-2` (pending): `--swap <file JSON>` áp từng cặp tìm và thay lên bản sao, mỗi đột biến chạy riêng và có kết quả riêng; chuỗi tìm không xuất hiện đúng một lần thì báo lỗi và không chạy
- [ ] `ac-3` (pending): Lệnh test được chạy trên bản sao chưa đổi trước; nếu đã đỏ thì tool báo `baseline-red` và không kết luận gì
- [ ] `ac-4` (pending): Sau khi chạy xong, lỗi, quá giờ hoặc bị ngắt, `git status` và nội dung mọi file của cây làm việc giống hệt trước khi chạy
- [ ] `ac-5` (pending): Bản sao nằm dưới `.harnix/tmp/`, được xóa khi xong; bản sao sót lại do bị ngắt được dọn ở lần chạy sau
- [ ] `ac-6` (pending): Thư mục phụ thuộc bị git bỏ qua chỉ được nối vào bản sao khi người gọi nêu `--link <thư mục>`; việc xóa bản sao không xóa nội dung thư mục đó
- [ ] `ac-7` (pending): Đường dẫn ra ngoài thư mục làm việc, qua symlink hoặc junction, bị từ chối

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-prove` (focused): Chứng minh test bắt lỗi trên bản sao, cây làm việc không đổi — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu TypeScript — chưa chạy / not yet run

## Decisions

- **d-isolated-copy** — Chạy trên bản sao dưới `.harnix/tmp/`, không sửa tại chỗ
  - _Why:_ Sửa tại chỗ nhanh hơn nhưng mất điện hoặc bị ngắt có thể để lại mã sai trong cây của người dùng
- **d-boundary** — Nới ranh giới kho tool: thêm một tool được ghi, chỉ dưới `.harnix/tmp/`
  - _Why:_ AGENTS.md hiện chỉ cho `knowledge` ghi cache; việc duyệt epic là quyết định của người dùng cho điểm này
- **trace-door** — Cửa hai chiều: gỡ tool là trở về như cũ
  - _Why:_ Không đổi dữ liệu lưu, schema hay hành vi của tool đang có

## Residual risks

- **r-copy-cost** (medium) — Bản sao của dự án lớn (Rust, monorepo) chậm vì phải build lại. Dấu hiệu: lần chạy thử trên repo Rust tạm lâu hơn 3 lần chạy tại chỗ. Giảm thiểu: `--link` cho thư mục phụ thuộc và chuyển biến môi trường build. Dừng: nếu vẫn chậm hơn 3 lần thì báo người dùng trước khi phát hành
- **r-link-delete** (high) — Xóa bản sao đi theo junction và xóa phụ thuộc thật. Dấu hiệu: test ac-6 đỏ. Giảm thiểu: gỡ liên kết trước khi xóa. Dừng: không phát hành nếu ac-6 chưa xanh trên Windows

## Evidence

_None recorded yet._
