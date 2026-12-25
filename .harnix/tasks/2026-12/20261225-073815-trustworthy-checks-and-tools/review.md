# Precommit, check và tool không báo xanh giả, không treo

- **ID:** 20261225-073815-trustworthy-checks-and-tools
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-25 07:38:15 +07:00
- **Updated:** 2026-12-25 11:22:33 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 2 | r-stdin-consumer: medium, r-staged-vs-worktree: low |

## Goal

`precommit` đọc đúng file đã stage và nói rõ file nào chưa đọc; tiến trình con của check và tool nhận stdin đã đóng; tool từ chối đối số thừa

## Relevant paths

- `src/core/tools/**`
- `src/utils/check-runner.ts`
- `test/unit/core/tools/**`
- `test/unit/utils/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/core/tools/args.ts` | modified | +20 / -0 |
| `src/core/tools/browser.ts` | modified | +2 / -0 |
| `src/core/tools/precommit.ts` | modified | +75 / -15 |
| `src/core/tools/text-files.ts` | modified | +20 / -6 |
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
| `src/skills/harnix-verify/references/tools.md` | modified | +1 / -1 |
| `src/utils/check-runner.ts` | modified | +2 / -0 |
| `src/utils/tool-process.ts` | modified | +1 / -0 |
| `test/unit/core/tools/args.test.ts` | modified | +13 / -0 |
| `test/unit/core/tools/precommit.test.ts` | modified | +76 / -3 |
| `test/unit/core/tools/registry.test.ts` | modified | +1 / -0 |
| `test/unit/core/tools/text-files.test.ts` | modified | +5 / -1 |
| `test/unit/utils/check-runner.test.ts` | modified | +7 / -0 |
| `test/unit/utils/tool-process.test.ts` | modified | +7 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix tool precommit` không đối số tìm thấy secret đã stage khi chạy từ gốc, từ thư mục con, và với tên file có dấu, dấu cách hoặc dấu nháy
- [x] `ac-2` (met): Đường dẫn tường minh không tồn tại hoặc là thư mục làm `precommit` thoát 2 và nêu tên đường dẫn
- [x] `ac-3` (met): File nhị phân, quá lớn hoặc vượt trần 500 file được liệt kê trong `skipped` kèm lý do và không tính vào `files`; bỏ qua vì quá lớn hoặc vượt trần làm `ok` là false
- [x] `ac-4` (met): Check và tool chạy chương trình đọc stdin tới hết thì chương trình nhận EOF ngay và kết thúc trong 5 giây
- [x] `ac-5` (met): Tool nhận đối số thừa thì thoát 2 và nêu đối số đó
- [x] `ac-6` (met): Phiên bản là 3.1.0-dev.2, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-25 11:21:24 +07:00)
- [x] `chk-precommit` (focused): Precommit và đối số của tool — pass (2026-12-25 11:18:44 +07:00)
- [x] `chk-stdin` (focused): Tiến trình con nhận EOF — pass (2026-12-25 11:18:48 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh — pass (2026-12-25 11:19:02 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-25 11:22:04 +07:00)
- [x] `chk-types` (full): Kiểm kiểu — pass (2026-12-25 11:22:13 +07:00)

## Decisions

- **skipped-fails-closed** — File quá lớn hoặc vượt trần làm precommit không đạt; file nhị phân chỉ được liệt kê.
  - _Why:_ Ảnh và font được stage thường xuyên nên chặn sẽ gây nhiễu, còn một file văn bản lớn chưa đọc thì chưa thể gọi là sạch.
- **trace-door** — Hoàn tác bằng một lần revert, không có dữ liệu phải chuyển đổi.
  - _Why:_ Không đổi schema TaskRecord, config hay manifest.

## Residual risks

- **r-stdin-consumer** (medium) — Một công cụ hiện dựa vào stdin mở sẽ đổi hành vi. Dấu hiệu: test with-server hoặc browser đỏ. Giảm thiểu: chạy đủ test của tool. Dừng: nếu có tool cần stdin thì cho tool đó khai báo riêng, không bỏ mặc định đóng.
- **r-staged-vs-worktree** (low) — precommit đọc bản trong thư mục làm việc, không đọc blob đã stage: file sửa tiếp sau khi stage có thể khác bản sẽ commit. Dòng dài hơn 2000 ký tự vẫn không được quét secret.

## Evidence

- `chk-precommit` — pass (2026-12-25 11:18:44 +07:00): pnpm exec vitest run test/unit/core/tools — exit 0
- `chk-stdin` — pass (2026-12-25 11:18:48 +07:00): pnpm exec vitest run test/unit/utils/check-runner.test.ts test/unit/utils/tool-process.test.ts — exit 0
- `chk-gates` — pass (2026-12-25 11:19:02 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-25 11:21:24 +07:00): pnpm test — exit 0
- `chk-lint` — pass (2026-12-25 11:22:04 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-25 11:22:13 +07:00): pnpm typecheck — exit 0
