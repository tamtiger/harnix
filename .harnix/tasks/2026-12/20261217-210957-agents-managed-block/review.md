# AGENTS.md cập nhật theo khối Harnix, giữ phần riêng của repo

- **ID:** 20261217-210957-agents-managed-block
- **Mode:** full
- **Epic:** 20261217-210956-agent-currency-repo-map-diff
- **Status:** completed/finishing
- **Created:** 2026-12-17 21:09:57 +07:00
- **Updated:** 2026-12-17 21:37:14 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | legacy-heading-eats-user-content: medium, agents-legacy-unmatched-heading: low |

## Goal

AGENTS.md cập nhật theo khối Harnix, giữ phần riêng của repo

## Relevant paths

- `AGENTS.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `src/commands/update.ts`
- `src/core/managed/agents-block.ts`
- `src/core/managed/project-files.ts`
- `src/templates/harnix/agents.ts`
- `test/integration/commands/update.test.ts`
- `test/unit/core/managed`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/commands/update.ts` | modified | +69 / -12 |
| `src/core/doctor/project.ts` | modified | +3 / -1 |
| `src/core/managed/agents-block.ts` | added | - |
| `src/core/managed/agents-file.ts` | added | - |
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
| `src/templates/harnix/agents.ts` | modified | +11 / -6 |
| `test/unit/core/managed/agents-block.test.ts` | added | - |
| `test/unit/core/managed/agents-file.test.ts` | added | - |
| `test/workflow/templates.test.ts` | modified | +8 / -2 |

## Acceptance criteria

- [x] `ac-1` (met): AGENTS.md chưa có thì được tạo với H1 rồi khối Harnix (chứa dòng version) giữa marker; có marker và khối chưa sửa mà template đổi thì chỉ khối được thay, nội dung trước và sau giữ nguyên byte, và updated có AGENTS.md
- [x] `ac-2` (met): AGENTS.md legacy không marker: bản nguyên gốc (hash khớp manifest) chuyển sang dạng marker; bản người dùng đã sửa thì lưu trước một bản sao vào .harnix/tmp/backups/AGENTS.md.<clock>, rồi chỉ hai mục sinh ra (## Project profile và ## Harnix) được thay bằng khối và dòng 'Harnix version: X.' cũ được xóa, mọi phần còn lại kể cả H1 giữ nguyên; không tìm thấy hai mục thì thêm khối vào cuối file kèm notice, không mất nội dung nào; kết quả update nêu đường dẫn tương đối của bản sao
- [x] `ac-3` (met): Khối bị sửa tay bên trong, marker lỗi hoặc trùng lặp thì update giữ nguyên file, báo preserved kèm hint; --dry-run không ghi; file CRLF vẫn giữ CRLF; lần update thứ hai không đổi byte nào
- [x] `ac-4` (met): Tài liệu và bản phát hành đồng bộ: README, AGENTS.md gốc, docs/HARNIX_PRD.md, docs/HARNIX_WORKFLOW.md, docs/IMPLEMENTATION_PLAN.md mô tả khối AGENTS.md có marker và hành vi update; version:sync tăng 2.47.0-dev.1 kèm CHANGELOG; pnpm test:gates xanh

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 21:36:20 +07:00)
- [x] `check-agents-block` (focused): Test tập trung: reconcile khối AGENTS.md, update và manifest — pass (2026-12-17 21:32:41 +07:00)
- [x] `check-gates` (focused): Gate hợp đồng nhanh: docs, cli-contract, skill, ngân sách token — pass (2026-12-17 21:33:00 +07:00)
- [x] `check-static` (full): Lint và typecheck chỉ-đọc — pass (2026-12-17 21:33:13 +07:00)

## Decisions

- **trace-door** — Cửa hai chiều: AGENTS.md nằm trong Git của người dùng, một lệnh git checkout hoàn nguyên; không cần migration dữ liệu.
  - _Why:_ Thay đổi chỉ ghi lại vùng hai heading sinh ra hoặc khối marker.
- **agents-block-scope** — Chỉ AGENTS.md dự án chuyển sang khối marker; file agent user-global giữ nguyên update --global.
  - _Why:_ Người dùng muốn file agent trong repo luôn mới mà vẫn giữ phần riêng; global đã có cơ chế riêng.
- **trace-door-backup** — Đính chính trace-door: file AGENTS.md có thể chưa được Git theo dõi (repo his), nên migration legacy đã sửa lưu bản sao vào .harnix/tmp/backups trước khi ghi.
  - _Why:_ Không thể dựa vào git checkout để hoàn nguyên.
- **trace-exercise-agents** — mode: full. Chạy dist/cli.js trên bản sao AGENTS.md của repo his (legacy đã sửa): dry-run không ghi và không tạo backup; update thật báo migrate-edited, backup giống hệt bản gốc, giữ các mục riêng, một H1, khối marker mang version 2.47.0-dev.1; update lần hai unchanged, file không đổi byte; doctor không báo gì cho AGENTS.md.
  - _Why:_ Bằng chứng chạy thật cho bề mặt CLI update, bù cho việc không có check exercise.
- **trace-diff-size** — Diff lớn (670 dòng, 28 file) chủ yếu do version-sync chạm 15 SKILL.md, README, CHANGELOG, docs; mã thật là agents-block.ts, agents-file.ts, update.ts, doctor project.ts, agents.ts và test.
  - _Why:_ Giải thích advisory cỡ diff.

## Residual risks

- **legacy-heading-eats-user-content** (medium) — Tripwire: fixture có mục riêng ngay sau ## Harnix bị mất. Mitigation: chỉ thay vùng giữa hai heading sinh ra và test từng nhánh. Stop condition: nếu mất dữ liệu ở bất kỳ fixture, bỏ heuristic và chỉ thêm khối cuối file.
- **agents-legacy-unmatched-heading** (low) — Legacy có hai mục sinh ra bị đổi tên hoặc chèn mục giữa chúng thì khối được thêm cuối file và có thể trùng nội dung cũ; hint trong agentsFile nhắc xóa tay. Tripwire: agentsFile.state là append. Bản sao lưu nằm ở .harnix/tmp/backups nên mất nếu thư mục tmp bị dọn.

## Evidence

- skipped (2026-12-17 21:16:28 +07:00): Task contract revised at persisted replan: Kiểm file AGENTS.md thật của repo his: dòng version nằm ngoài hai mục sinh ra và file chưa được Git theo dõi nên cần bản sao lưu
- skipped (2026-12-17 21:16:29 +07:00): Task contract revised at persisted replan: Kiểm file AGENTS.md thật của repo his: dòng version nằm ngoài hai mục sinh ra và file chưa được Git theo dõi nên cần bản sao lưu
- `check-agents-block` — pass (2026-12-17 21:32:41 +07:00): pnpm vitest run test/unit/core/managed test/unit/commands/update.test.ts test/integration/commands/update.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-gates` — pass (2026-12-17 21:33:00 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-static` — pass (2026-12-17 21:33:13 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-17 21:36:20 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
