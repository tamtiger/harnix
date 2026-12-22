# Cảnh báo ở ready khi bằng chứng không kiểm lại được hoặc giao diện chưa được chạy thật

- **ID:** 20261222-192358-evidence-trust-advisories
- **Mode:** full
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 19:23:58 +07:00
- **Updated:** 2026-12-22 20:12:51 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 1 | risk-1: medium |

## Goal

Cảnh báo ở ready khi bằng chứng không kiểm lại được hoặc giao diện chưa được chạy thật

## Relevant paths

- `AGENTS.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/core/workflow/exercise-advisory.ts`
- `src/core/workflow/ready.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -0 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-advisories.mjs` | modified | +30 / -1 |
| `src/core/workflow/exercise-advisory.ts` | modified | +16 / -4 |
| `src/core/workflow/ready.ts` | modified | +2 / -0 |
| `src/core/workflow/untracked-evidence-advisory.ts` | added | - |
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
| `test/unit/core/workflow/exercise-advisory.test.ts` | modified | +34 / -0 |
| `test/unit/core/workflow/ready.test.ts` | modified | +11 / -0 |
| `test/unit/core/workflow/untracked-evidence-advisory.test.ts` | added | - |
| `test/workflow/self-host.test.ts` | modified | +3 / -8 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix workflow --transition ready/ready --dry-run` thêm advisory nêu id required check khi lệnh của check tham chiếu file dưới `.harnix/`: với `.harnix/tmp/` thì luôn cảnh báo và gợi ý chuyển script sang đường dẫn được Git theo dõi, kể cả khi `inputs` đã nêu file; với đường dẫn `.harnix/` khác thì chỉ cảnh báo khi `inputs` không khớp file; lệnh không tham chiếu `.harnix/` thì không cảnh báo
- [x] `ac-2` (met): Task có `relevantPaths` chứa file giao diện (`.tsx`, `.jsx`, `.vue`, `.svelte`, `.html`, `.css`, `.scss`, `.cshtml`, `.razor`; bỏ file test) mà không có required check exercise thì `--dry-run` nêu khoảng trống này một lần; nếu advisory tiêu chí quan sát được hoặc advisory bề mặt CLI/skill đã phát thì không thêm advisory giao diện
- [x] `ac-3` (met): Cả hai advisory chỉ là thông tin: `valid`, exit code và TaskRecord không đổi, và `docs/HARNIX_WORKFLOW.md` cùng `AGENTS.md` mô tả đúng hành vi mới

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 20:12:05 +07:00)
- [x] `chk-advisory` (focused): Unit test advisory ready — pass (2026-12-22 20:06:21 +07:00)
- [x] `chk-exercise` (focused): exercise: chạy bản build trên repo nháp có file giao diện và check trỏ vào .harnix/tmp, đọc advisory của --dry-run — pass (2026-12-22 20:06:54 +07:00)
- [x] `chk-gates` (focused): contract test nhanh — pass (2026-12-22 20:09:52 +07:00)
- [x] `check-lint` (full): lint và format — pass (2026-12-22 20:12:39 +07:00)
- [x] `check-typecheck` (full): typecheck — pass (2026-12-22 20:12:47 +07:00)

## Decisions

- **dec-1** — Chỉ cảnh báo, không đổi công thức inputDigest và không chặn ready
  - _Why:_ Công thức digest là hợp đồng đóng băng; cách sửa đã có sẵn là thêm file vào inputs hoặc chuyển script vào repo
- **trace-door** — Cửa hai chiều: hai advisory chỉ-thông-tin, một revert khôi phục hết
  - _Why:_ Không đổi dữ liệu, hợp đồng digest hay gate

## Residual risks

- **risk-1** (medium) — Nhận diện file giao diện theo phần mở rộng có thể nhắc thừa với sửa nhỏ; chưa chứng minh được việc thiếu exercise gây ra các lần người dùng phải sửa sau finish

## Evidence

- skipped (2026-12-22 19:29:42 +07:00): Task contract revised at persisted replan: Sửa trước khi duyệt: ac-1 phải giữ cảnh báo cho .harnix/tmp dù đã nêu trong inputs, ac-2 định nghĩa theo đường dẫn và không báo trùng
- skipped (2026-12-22 19:30:03 +07:00): Task contract revised at persisted replan: assertBuilt chỉ kiểm dist tồn tại nên bản build cũ vẫn pass; build trước khi exercise
- `chk-advisory` — pass (2026-12-22 20:06:21 +07:00): pnpm exec vitest run test/unit/core/workflow/exercise-advisory.test.ts test/unit/core/workflow/transition-advisories.test.ts test/unit/core/workflow/ready.test.ts — exit 0
- `chk-exercise` — pass (2026-12-22 20:06:54 +07:00): bash -c pnpm run build && node scripts/exercise-advisories.mjs — exit 0
- `chk-gates` — pass (2026-12-22 20:09:52 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-22 20:12:05 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-22 20:12:39 +07:00): pnpm lint — exit 0
- `check-typecheck` — pass (2026-12-22 20:12:47 +07:00): pnpm typecheck — exit 0
