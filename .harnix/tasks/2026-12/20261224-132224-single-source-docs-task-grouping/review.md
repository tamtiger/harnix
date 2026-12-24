# Tài liệu một nguồn và luật gom task rõ ràng

- **ID:** 20261224-132224-single-source-docs-task-grouping
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** planning/planning
- **Created:** 2026-12-24 13:22:24 +07:00
- **Updated:** 2026-12-24 13:26:36 +07:00

**Verdict:** PENDING — 0/8 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/8 met or waived |
| Required checks | 0% | 0/7 passed |
| Residual risks | 1 | risk-lost-rule: medium |

## Goal

Mỗi hợp đồng còn một bản đúng với mã, AGENTS.md chỉ giữ luật hiện hành, và agent gom việc thành ít task Full thay vì nhiều epic và task Lite

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs`
- `src/core/workflow/epic-init-advisory.ts`
- `src/core/workflow/epic-merge-advisory.ts`
- `src/core/workflow/init-epic.ts`
- `src/skills/harnix-plan`
- `src/templates/harnix`
- `test/unit/core/workflow`
- `test/unit/docs`
- `test/workflow`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): Mỗi mục từ 1 đến 4.25 xuất hiện đúng một lần trong docs/IMPLEMENTATION_PLAN.md, và test đỏ khi một tiêu đề bị lặp
- [ ] `ac-2` (pending): Mọi câu hợp đồng chỉ có ở một trong hai bản được giữ, hoặc nằm trong bảng đối chiếu kèm chỗ trong mã chứng minh nó đã cũ; field, enum và transition không đổi
- [ ] `ac-3` (pending): PRD nêu đúng số lệnh public mà CLI có và đúng đường dẫn guide, có test so số đó với CLI; HARNESS_RESEARCH.md không còn hai mục 3.11 và có OpenCode, Cursor
- [ ] `ac-4` (pending): AGENTS.md không còn dòng kể lịch sử phiên bản kiểu từ 2.x, From 2.x, Since 2.x, nhỏ hơn 46.800 byte, và có test chặn mốc phiên bản quay lại
- [ ] `ac-5` (pending): Mọi luật hiện hành trong AGENTS.md cũ còn trong bản mới hoặc ở tài liệu được trỏ tới, theo bảng đối chiếu; test ghim câu chữ được chuyển theo, không bị xóa
- [ ] `ac-6` (pending): Hướng dẫn epic nêu rõ: một yêu cầu tối đa một epic, việc nhỏ là slice trong một task Full, member Lite chỉ khi tách được bằng rủi ro hoặc thứ tự, mở epic thứ hai phải có người dùng đồng ý
- [ ] `ac-7` (pending): --init-epic, kể cả --dry-run, trả lời khuyên gộp trong trường advisories của JSON ở stdout, không chỉ ở stderr
- [ ] `ac-8` (pending): --init-epic nêu lời khuyên khi đã có epic khác mà mọi member còn planning, và không nêu khi epic kia đã bắt đầu hoặc đã xong

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án — chưa chạy / not yet run
- [ ] `chk-docs` (focused): Toàn vẹn hợp đồng, dữ kiện PRD, AGENTS.md và hợp đồng CLI — chưa chạy / not yet run
- [ ] `chk-epic-advice` (focused): Lời khuyên gộp member và cảnh báo epic thứ hai — chưa chạy / not yet run
- [ ] `chk-exercise-init-epic` (focused): Exercise: --init-epic qua CLI, chỉ đọc stdout vẫn thấy lời khuyên — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Test hợp đồng nhanh, gồm trần token và nguồn skill — chưa chạy / not yet run
- [ ] `check-lint` (full): Định dạng và ESLint — chưa chạy / not yet run
- [ ] `check-typecheck` (full): Kiểm kiểu — chưa chạy / not yet run

## Decisions

- **move-version-history** — Chuyển lịch sử phiên bản ra khỏi AGENTS.md, chỉ giữ luật hiện hành
  - _Why:_ Người dùng chốt 2026-12-24; file 77.892 byte được nạp ở mọi session của repo này
- **one-epic-few-full** — Một yêu cầu tối đa một epic, ưu tiên ít task Full nhiều slice; hạn chế nhiều task Lite
  - _Why:_ Người dùng yêu cầu 2026-12-24 sau khi agent tạo 3 epic và 12 task cho một yêu cầu; skill chỉ giới hạn member trong từng epic và cảnh báo chỉ in ở stderr
- **keep-skill-version-stamp** — Giữ dấu version trong từng SKILL.md, xem lại khi task này xong
  - _Why:_ Bộ nạp skill đang bắt buộc trường này

## Residual risks

- **risk-lost-rule** (medium) — Gộp hoặc cắt tài liệu làm mất một luật đang có hiệu lực. Dấu hiệu: bảng đối chiếu có dòng không có nơi chứa mới. Dừng khi hai bản mâu thuẫn mà mã không phân xử được, và hỏi người dùng.

## Evidence

_None recorded yet._
