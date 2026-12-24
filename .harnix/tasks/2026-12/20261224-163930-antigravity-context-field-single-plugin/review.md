# Antigravity: đổi trường context và bỏ plugin thừa khi có bằng chứng

- **ID:** 20261224-163930-antigravity-context-field-single-plugin
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-24 16:39:30 +07:00
- **Updated:** 2026-12-24 16:50:53 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 5/5 passed |
| Residual risks | 2 | risk-desktop-unverified: high, risk-system-message: medium |

## Goal

Adapter Antigravity dùng trường context còn được hỗ trợ và chỉ cài plugin ở thư mục được agy và Desktop thật sự nạp

## Relevant paths

- `AGENTS.md`
- `README.md`
- `docs`
- `scripts/exercise-antigravity-hook.mjs`
- `src/commands/internal-context.ts`
- `src/core/global`
- `src/core/platform`
- `test/platform`
- `test/unit/core/platform`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `scripts/exercise-antigravity-hook.mjs` | modified | +25 / -3 |
| `test/workflow/field-exercise-scripts.test.ts` | modified | +11 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Hook context Antigravity phát systemMessage khi phiên agy thật chứng minh model nhận được, ngược lại giữ ephemeralMessage, và kết quả thử được ghi trong research/
- [x] `ac-2` (met): Plugin antigravity-cli chỉ bị bỏ khi có bằng chứng cả agy và Antigravity Desktop nạp plugin config/plugins; thiếu bằng chứng Desktop thì giữ nguyên và ghi rõ
- [x] `ac-3` (met): Nếu bỏ plugin, update --global gỡ file Harnix chưa bị sửa ở antigravity-cli, giữ file người dùng đã sửa và doctor --global vẫn báo installed

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-24 16:47:14 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-24 16:50:25 +07:00)
- [x] `chk-antigravity` (focused): chk-antigravity — pass (2026-12-24 16:46:36 +07:00)
- [x] `chk-exercise-agy` (focused): chk-exercise-agy — pass (2026-12-24 16:46:00 +07:00)
- [x] `check-typecheck` (full): check-typecheck — pass (2026-12-24 16:50:38 +07:00)

## Decisions

- **keep-ephemeral-message** — Giữ ephemeralMessage vì agy 1.6.4 không chuyển systemMessage tới model.
  - _Why:_ Hai phiên thật với systemMessage đều trả NONE.
- **keep-cli-plugin** — Giữ plugin antigravity-cli vì không có bằng chứng từ Antigravity Desktop; người dùng không dùng Desktop.
  - _Why:_ Bỏ nhầm làm mất hook của người dùng Desktop.
- **ac3-not-applicable** — ac-3 không phát sinh: plugin antigravity-cli không bị bỏ nên không có gì phải gỡ.
  - _Why:_ Tiêu chí có điều kiện 'nếu bỏ plugin'.

## Residual risks

- **risk-desktop-unverified** (high) — Desktop chỉ nạp antigravity-cli/plugins thì bỏ plugin làm mất hook trên Desktop; chỉ bỏ khi người dùng xác nhận Desktop chạy hook từ config/plugins (Mitigation: thiếu bằng chứng thì giữ)
- **risk-system-message** (medium) — systemMessage có thể hiện cho người dùng hoặc không tới model; chỉ đổi khi phiên agy thật cho thấy model nhận được (Mitigation: giữ ephemeralMessage)

## Evidence

- `chk-exercise-agy` — pass (2026-12-24 16:46:00 +07:00): mode: full. Đã chạy node scripts/exercise-antigravity-hook.mjs --field ephemeralMessage --keep-login: exit 0, context tới model ở cả hai phiên agy 1.6.4. Đối chứng --field systemMessage exit 1: model không nhận được.
- `chk-antigravity` — pass (2026-12-24 16:46:36 +07:00): pnpm exec vitest run test/platform test/unit/core/platform test/unit/core/global test/integration/commands/global-doctor.test.ts — exit 0
- `check-lint` — pass (2026-12-24 16:47:14 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-24 16:50:25 +07:00): pnpm test — exit 0
- `check-typecheck` — pass (2026-12-24 16:50:38 +07:00): pnpm typecheck — exit 0
