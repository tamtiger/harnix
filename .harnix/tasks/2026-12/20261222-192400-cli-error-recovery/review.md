# Lỗi đường dẫn task và harnix tool --help chỉ ra cách sửa

- **ID:** 20261222-192400-cli-error-recovery
- **Mode:** full
- **Epic:** 20261222-192357-session-audit-evidence-and-cli-deadends
- **Status:** completed/finishing
- **Created:** 2026-12-22 19:24:00 +07:00
- **Updated:** 2026-12-22 20:29:44 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 5/5 passed |
| Residual risks | 1 | risk-1: low |

## Goal

Lỗi đường dẫn task và harnix tool --help chỉ ra cách sửa

## Relevant paths

- `src/commands/workflow-error-hints.ts`
- `src/core/tasks/task-validate.ts`
- `src/core/tools/run.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-cli-recovery.mjs` | added | - |
| `src/commands/workflow-error-hints.ts` | modified | +10 / -1 |
| `src/core/doctor/project-tasks.ts` | modified | +2 / -9 |
| `src/core/tasks/task-validate-common.ts` | modified | +20 / -0 |
| `src/core/tasks/task-validate.ts` | modified | +2 / -5 |
| `src/core/tools/run.ts` | modified | +1 / -1 |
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
| `test/unit/commands/workflow-error-hints.test.ts` | modified | +11 / -0 |
| `test/unit/core/tasks/task-validate.test.ts` | modified | +36 / -0 |
| `test/unit/core/tools/help.test.ts` | modified | +13 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix workflow --set-paths` và `--batch` với đường dẫn có dấu `/` cuối, tiền tố `./` hoặc dấu `\` thì lỗi nêu đúng đường dẫn bị từ chối và `hint` đưa dạng đã chuẩn hóa; đường dẫn đi ra ngoài repo vẫn bị từ chối và đường dẫn có `[]` vẫn được nhận
- [x] `ac-2` (met): `harnix tool --help` thoát mã 0 và trả cùng danh mục như `harnix tool`; tên tool lạ vẫn lỗi mã 2
- [x] `ac-3` (met): Refactor thuần: chỉ còn một định nghĩa `isSafeRepositoryPath`, `doctor/project-tasks.ts` dùng lại hàm ở `core/tasks/task-validate-common.ts`; `behavior-snapshot.golden.json` không đổi

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 20:28:43 +07:00)
- [x] `chk-cli` (focused): Unit test validate task, doctor, harnix tool, kèm cli-contract — pass (2026-12-22 20:21:40 +07:00)
- [x] `chk-exercise` (focused): exercise: chạy bản build với ba dạng đường dẫn sai và harnix tool --help — pass (2026-12-22 20:21:50 +07:00)
- [x] `check-lint` (full): lint và format — pass (2026-12-22 20:29:29 +07:00)
- [x] `check-typecheck` (full): typecheck — pass (2026-12-22 20:29:39 +07:00)

## Decisions

- **dec-1** — Nêu dạng đúng trong hint, không âm thầm chuẩn hóa đường dẫn
  - _Why:_ Giữ validator TaskRecord nguyên vẹn, không đổi dữ liệu đã lưu

## Residual risks

- **risk-1** (low) — Số lần gặp trong một tuần thấp (2 lỗi đường dẫn, 3 lần --help, mỗi loại 1 session); đáng làm vì rẻ, không vì tần suất

## Evidence

- `chk-cli` — pass (2026-12-22 20:21:40 +07:00): pnpm exec vitest run test/unit/core/tasks test/unit/core/tools test/unit/core/doctor test/unit/commands test/workflow/cli-contract.test.ts — exit 0
- `chk-exercise` — pass (2026-12-22 20:21:50 +07:00): bash -c pnpm run build && node scripts/exercise-cli-recovery.mjs — exit 0
- `check-suite` — pass (2026-12-22 20:28:43 +07:00): pnpm test — exit 0
- `check-lint` — pass (2026-12-22 20:29:29 +07:00): pnpm lint — exit 0
- `check-typecheck` — pass (2026-12-22 20:29:39 +07:00): pnpm typecheck — exit 0
