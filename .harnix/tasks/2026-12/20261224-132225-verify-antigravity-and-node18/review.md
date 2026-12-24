# Kiểm thật hook Antigravity và gói trên Node 18

- **ID:** 20261224-132225-verify-antigravity-and-node18
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** completed/finishing
- **Created:** 2026-12-24 13:22:25 +07:00
- **Updated:** 2026-12-24 15:21:13 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 3 | risk-agy-login: medium, antigravity-desktop-unverified: low, antigravity-ephemeral-deprecated: medium |

## Goal

Biết chắc hook Antigravity và gói trên Node 18 có chạy thật không, để người dùng quyết sàn Node và công cụ bằng số liệu

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/GLOBAL_SETUP_REFACTOR_PLAN.md`
- `docs/HARNESS_RESEARCH.md`
- `docs/HARNIX_PRD.md`
- `package.json`
- `scripts`
- `src/commands/internal-context.ts`
- `src/configurators/antigravity.ts`
- `src/core/doctor`
- `src/core/platform`
- `src/skills`
- `test/integration/commands/global-doctor.test.ts`
- `test/platform`
- `test/safety`
- `test/unit/core/doctor`
- `test/unit/core/platform`
- `test/workflow`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/GLOBAL_SETUP_REFACTOR_PLAN.md` | modified | +1 / -1 |
| `docs/HARNESS_RESEARCH.md` | modified | +30 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-antigravity-hook.mjs` | added | - |
| `scripts/scan-release-assertions.mjs` | modified | +1 / -2 |
| `scripts/setup-exit-contract.mjs` | modified | +3 / -3 |
| `scripts/smoke-node-floor.mjs` | added | - |
| `src/core/doctor/finding-codes.ts` | modified | +1 / -6 |
| `src/core/doctor/global-status.ts` | modified | +5 / -22 |
| `src/core/doctor/score-checks.ts` | modified | +1 / -1 |
| `src/core/platform/facts.ts` | modified | +9 / -3 |
| `src/core/platform/records.ts` | modified | +2 / -2 |
| `src/core/platform/registry.ts` | modified | +1 / -1 |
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
| `test/integration/commands/global-doctor.test.ts` | modified | +2 / -4 |
| `test/platform/setup-lifecycle.test.ts` | modified | +1 / -1 |
| `test/safety/release-scanner-platforms.test.ts` | modified | +1 / -1 |
| `test/unit/core/doctor/global-status.test.ts` | modified | +3 / -4 |
| `test/unit/core/platform/registry.test.ts` | modified | +2 / -1 |
| `test/workflow/docs-task-contract.test.ts` | modified | +17 / -0 |
| `test/workflow/field-exercise-scripts.test.ts` | added | - |
| `test/workflow/setup-exit-contract.test.ts` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Một phiên agy thật với profile dùng một lần cho biết plugin ở thư mục nào được nạp và PreInvocation có gọi harnix context hay không, bằng log của phiên đó
- [x] `ac-2` (met): Trạng thái hook Antigravity trong registry, doctor và PRD khớp với kết quả quan sát được
- [x] `ac-3` (met): Profile Antigravity thật của người dùng không đổi sau khi kiểm, và profile tạm cùng tiến trình agy đã được dọn
- [x] `ac-4` (met): Gói đã đóng, cài bằng Node hiện tại, chạy init, setup sáu nền tảng, status, preflight, run-check, context và repo-map trên Node 18 với home giả; script nêu tên lệnh lỗi và exit 1 nếu có
- [x] `ac-5` (met): Kết quả hai phép kiểm cùng khuyến nghị về sàn Node, vitest và công cụ build nằm trong docs/HARNESS_RESEARCH.md để người dùng quyết

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-24 15:19:50 +07:00)
- [x] `chk-antigravity` (focused): Adapter và registry Antigravity khớp kết quả quan sát — pass (2026-12-24 15:15:57 +07:00)
- [x] `chk-exercise-agy` (focused): Exercise: agy thật với profile dùng một lần, so profile thật trước và sau — pass (2026-12-24 15:16:22 +07:00)
- [x] `chk-exercise-node18` (focused): Exercise: gói đã đóng chạy trên Node 18 — pass (2026-12-24 15:16:46 +07:00)
- [x] `check-lint` (full): Định dạng và ESLint — pass (2026-12-24 15:20:30 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu — pass (2026-12-24 15:20:40 +07:00)
- [x] `chk-docs` (focused): HARNESS_RESEARCH.md có mục kết quả và khuyến nghị — pass (2026-12-24 15:16:51 +07:00)

## Decisions

- **measure-node-first** — Chạy gói trên Node 18 trước, chưa đổi sàn Node, vitest hay tsup trong task này
  - _Why:_ Người dùng chốt 2026-12-24; nâng sàn là thay đổi phá vỡ tương thích và cần số liệu
- **allow-disposable-agy** — Được chạy agy thật với profile dùng một lần
  - _Why:_ Người dùng chốt 2026-12-24; tài liệu hiện hành không liệt kê PreInvocation cho plugin
- **antigravity-readiness-observed** — Bản cài Antigravity lành báo installed, giữ notice nói rõ Desktop và IDE chưa kiểm
  - _Why:_ Phiên agy 1.6.4 thật cho thấy hook của plugin chạy và context tới model; hook workspace cùng tên không đè nó

## Residual risks

- **risk-agy-login** (medium) — Profile dùng một lần có thể đòi đăng nhập Antigravity. Khi đó dừng và nhờ người dùng đăng nhập; không chép credential từ profile thật.
- **antigravity-desktop-unverified** (low) — Hook Antigravity trên ứng dụng Desktop và IDE chưa được kiểm thật
- **antigravity-ephemeral-deprecated** (medium) — Trường ephemeralMessage của Antigravity đã deprecated; khi agy bỏ hẳn, context sẽ không tới model (Mitigation: Chạy lại scripts/exercise-antigravity-hook.mjs khi agy lên bản mới rồi mới đổi sang systemMessage)

## Evidence

- `chk-antigravity` — pass (2026-12-24 15:15:57 +07:00): pnpm exec vitest run test/platform/setup-antigravity.test.ts test/unit/core/platform — exit 0
- `chk-exercise-agy` — pass (2026-12-24 15:16:22 +07:00): node scripts/exercise-antigravity-hook.mjs — exit 0
- `chk-exercise-node18` — pass (2026-12-24 15:16:46 +07:00): node scripts/smoke-node-floor.mjs — exit 0
- `chk-docs` — pass (2026-12-24 15:16:51 +07:00): pnpm exec vitest run test/workflow/docs-task-contract.test.ts — exit 0
- `check-suite` — pass (2026-12-24 15:19:50 +07:00): pnpm test — exit 0
- `check-lint` — pass (2026-12-24 15:20:30 +07:00): pnpm lint — exit 0
- `check-typecheck` — pass (2026-12-24 15:20:40 +07:00): pnpm typecheck — exit 0
