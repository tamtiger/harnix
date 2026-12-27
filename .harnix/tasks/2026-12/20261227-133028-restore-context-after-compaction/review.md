# Gửi lại khối task sau khi Claude Code nén context

- **ID:** 20261227-133028-restore-context-after-compaction
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-27 13:30:28 +07:00
- **Updated:** 2026-12-27 16:25:26 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 3 | risk-double: medium, risk-user-hooks: medium, compact-hook-under-load: low |

## Goal

Khi Claude Code nén context lúc đang có task dở dang, agent nhận lại ngay khối task của Harnix mà không phải tự hỏi lại.

## Relevant paths

- `docs/HARNIX_PRD.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `scripts/exercise-claude-compact.mjs`
- `src/commands/internal-context.ts`
- `src/configurators/claude.ts`
- `src/core/platform`
- `test/platform/claude-global.test.ts`
- `test/unit/commands`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +9 / -9 |
| `docs/HARNESS_RESEARCH.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +1 / -1 |
| `docs/prompts/ecosystem-review-and-feature-gap.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-claude-compact.mjs` | added | - |
| `src/commands/internal-context.ts` | modified | +33 / -1 |
| `src/configurators/claude.ts` | modified | +39 / -28 |
| `src/core/context/session-cache.ts` | modified | +13 / -1 |
| `src/core/doctor/claude-hook-shell-finding.ts` | modified | +5 / -1 |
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
| `test/platform/claude-global.test.ts` | modified | +38 / -3 |
| `test/platform/claude-hook-shell.test.ts` | modified | +1 / -0 |
| `test/platform/settings-json-fidelity.test.ts` | modified | +20 / -5 |
| `test/unit/commands/internal-context.test.ts` | modified | +64 / -1 |
| `test/unit/core/context/session-cache.test.ts` | modified | +15 / -1 |
| `test/workflow/field-exercise-scripts.test.ts` | modified | +28 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Khi hook nhận sự kiện SessionStart với source compact trong dự án có task chưa kết thúc, lệnh harnix context in lại khối task dù phiên đó đã nhận đúng khối này trước đó.
- [x] `ac-2` (met): Prompt kế tiếp sau khi nén không nhận lại cùng khối đó lần thứ hai.
- [x] `ac-3` (met): Với source khác compact, không có task chưa kết thúc, hoặc ở ngoài dự án Harnix, sự kiện SessionStart không in gì và thoát 0.
- [x] `ac-4` (met): harnix setup và update --global thêm đúng một nhóm SessionStart của Harnix vào settings.json của Claude Code, giữ nguyên từng nhóm hook của người dùng; uninstall --global gỡ đúng nhóm đó.
- [x] `ac-5` (met): Trong một phiên Claude Code thật, sau /compact model nêu lại đúng id của task đang làm mà không gọi công cụ nào.
- [x] `ac-6` (met): Tài liệu hợp đồng hook, PRD và CHANGELOG mô tả nhóm hook mới, và phiên bản được tăng một lần.

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-27 16:21:37 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-27 16:25:07 +07:00)
- [x] `chk-hook` (focused): chk-hook — pass (2026-12-27 16:21:52 +07:00)
- [x] `chk-exercise-compact` (focused): Exercise: nén context trong phiên Claude Code thật, model nêu đúng id của task — pass (2026-12-27 16:22:10 +07:00)
- [x] `chk-gates` (focused): chk-gates — pass (2026-12-27 16:20:52 +07:00)
- [x] `check-typecheck` (full): Kiểm tra kiểu — pass (2026-12-27 16:20:50 +07:00)

## Decisions

- **trace-door** — Đổi được hai chiều: gỡ nhóm hook bằng update --global của bản trước hoặc uninstall --global.
  - _Why:_ Không đổi dữ liệu task; chỉ thêm một nhóm hook trong settings.json.
- **dec-claude-only** — Chỉ làm cho Claude Code; Kiro và Codex để sau.
  - _Why:_ Kiro không kích hoạt PostCompact khi nén ở chế độ không tương tác; Codex cần người dùng duyệt lại hook và người dùng nói chưa cần.

## Residual risks

- **risk-double** (medium) — Hook gửi trùng khối task làm tốn token. Dấu hiệu: prompt sau khi nén nhận lại đúng khối vừa gửi. Giảm thiểu: vẫn ghi vào ô nhớ của phiên khi gửi do nén. Dừng: nếu ô nhớ và sự kiện không khớp nhau sau một lần sửa thì lên lại kế hoạch.
- **risk-user-hooks** (medium) — Cập nhật làm hỏng nhóm SessionStart của người dùng. Dấu hiệu: test có sẵn nhóm lạ trong cùng mảng bị đổi. Giảm thiểu: khớp theo command và sự kiện, ghi nguyên tử. Dừng: có bất kỳ byte nào ngoài nhóm của Harnix bị đổi.
- **compact-hook-under-load** (low) — Khi máy quá tải, Claude Code có thể bỏ kết quả hook SessionStart vì quá 5 giây (1 trong 8 lần thử thật, lần đó chạy cùng lúc với test); khi đó khối task được gửi lại ở prompt kế tiếp

## Evidence

- `check-typecheck` — pass (2026-12-27 16:20:50 +07:00): pnpm typecheck — exit 0
- `chk-gates` — pass (2026-12-27 16:20:52 +07:00): pnpm test:gates — exit 0
- `chk-hook` — pass (2026-12-27 16:21:52 +07:00): pnpm exec vitest run test/unit/commands test/unit/core/context test/platform/claude-global.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-27 16:21:37 +07:00): pnpm lint — exit 0
- `chk-exercise-compact` — pass (2026-12-27 16:22:10 +07:00): node scripts/exercise-claude-compact.mjs — exit 0
- `check-suite` — pass (2026-12-27 16:25:07 +07:00): pnpm test — exit 0
