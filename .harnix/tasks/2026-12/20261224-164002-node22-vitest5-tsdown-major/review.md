# Bản major: Node tối thiểu 22, vitest 5 và build bằng tsdown

- **ID:** 20261224-164002-node22-vitest5-tsdown-major
- **Mode:** full
- **Follow-up of:** 20261224-163930-antigravity-context-field-single-plugin
- **Status:** completed/finishing
- **Created:** 2026-12-24 16:40:02 +07:00
- **Updated:** 2026-12-24 17:32:06 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 4 | risk-vitest5-coverage: medium, risk-node22-users: medium, vitest5-coverage-gap: high, tsdown-blocked: high |

## Goal

Phát hành 3.0.0 yêu cầu Node từ 22, chạy test bằng vitest 5 và đóng gói bằng tsdown mà gói cài không đổi nội dung

## Relevant paths

- `.pnpmfile.mjs`
- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs`
- `package.json`
- `pnpm-lock.yaml`
- `scripts`
- `src/core/tools/redact.ts`
- `src/core/workflow/init-default-inputs.ts`
- `src/skills`
- `test`
- `tsconfig.json`
- `tsdown.config.ts`
- `vitest.config.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `.pnpmfile.mjs` | modified | +0 / -1 |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +3 / -3 |
| `docs/HARNESS_RESEARCH.md` | modified | +3 / -3 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +3 / -3 |
| `package.json` | modified | +8 / -8 |
| `pnpm-lock.yaml` | modified | +561 / -754 |
| `scripts/exercise-tool.mjs` | modified | +2 / -2 |
| `src/core/tools/redact.ts` | modified | +8 / -4 |
| `src/core/workflow/init-default-inputs.ts` | modified | +1 / -1 |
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
| `test/integration/commands/archive.test.ts` | modified | +1 / -1 |
| `test/integration/commands/audit.test.ts` | modified | +1 / -1 |
| `test/integration/commands/checks.test.ts` | modified | +1 / -1 |
| `test/integration/commands/context-report.test.ts` | modified | +1 / -1 |
| `test/integration/commands/epic.test.ts` | modified | +1 / -1 |
| `test/integration/commands/learning.test.ts` | modified | +1 / -1 |
| `test/integration/commands/pause.test.ts` | modified | +2 / -2 |
| `test/integration/commands/repo-map-internal.test.ts` | modified | +1 / -1 |
| `test/integration/commands/resume.test.ts` | modified | +2 / -2 |
| `test/integration/commands/status.test.ts` | modified | +2 / -2 |
| `test/integration/commands/tasks.test.ts` | modified | +1 / -1 |
| `test/integration/commands/verify-plan.test.ts` | modified | +1 / -1 |
| `test/integration/commands/workflow-batch.test.ts` | modified | +2 / -2 |
| `test/integration/commands/workflow-command.test.ts` | modified | +2 / -2 |
| `test/integration/commands/workflow-flags.test.ts` | modified | +2 / -2 |
| `test/integration/commands/workflow-handler-utils.test.ts` | modified | +1 / -1 |
| `test/integration/commands/workflow-handlers.test.ts` | modified | +9 / -9 |
| `test/integration/commands/workflow-lifecycle-handlers.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/cli-errors.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/cli-lifecycle.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/cli-real-process.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/cli-workflow.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/doctor-exit.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/epic-next-selection.test.ts` | modified | +1 / -1 |

_(23 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): package.json engines là >=22, README, PRD, IMPLEMENTATION_PLAN và AGENTS.md nêu cùng mức đó, phiên bản là 3.0.0 và CHANGELOG nói rõ Node 18 đến 21 không còn được hỗ trợ
- [x] `ac-2` (met): Gói cài chạy đạt trên bản Node 22 thấp nhất qua scripts/smoke-node-floor.mjs
- [x] `ac-3` (met): Build bằng tsdown cho dist/cli.js và mọi dist/tools/*.mjs như trước, pack:check và smoke:tarball đạt, không còn phụ thuộc tsup
- [x] `ac-4` (met): Toàn bộ suite đạt trên vitest 5 với ngưỡng coverage đo lại theo provider của vitest 5 (người dùng đồng ý 2026-12-24)

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-24 17:29:32 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-24 17:31:43 +07:00)
- [x] `chk-pack` (focused): chk-pack — pass (2026-12-24 17:28:28 +07:00)
- [x] `chk-floor` (focused): chk-floor — pass (2026-12-24 17:28:52 +07:00)
- [x] `chk-gates` (focused): chk-gates — pass (2026-12-24 17:29:03 +07:00)
- [x] `check-typecheck` (full): check-typecheck — pass (2026-12-24 17:31:50 +07:00)

## Decisions

- **rebaseline-coverage** — Đặt lại ngưỡng coverage theo số đo vitest 5: lines 95.9, statements 94.4, functions 98, branches 88.8.
  - _Why:_ Người dùng đồng ý; cùng mã và test, chỉ cách đo khác.
- **older-tsdown** — Ghim tsdown 0.23.11 (rolldown 1.5.x) thay vì 0.23.12 mới phát hành dưới một ngày.
  - _Why:_ Không miễn trừ chính sách minimumReleaseAge của pnpm.

## Residual risks

- **risk-vitest5-coverage** (medium) — vitest 5 đếm coverage khác làm ngưỡng đỏ (Mitigation: không hạ ngưỡng, dừng và báo người dùng)
- **risk-node22-users** (medium) — Người dùng còn Node 18 đến 21 không cài được 3.0.0 (Mitigation: nêu rõ trong CHANGELOG và README)
- **vitest5-coverage-gap** (high) — vitest 5 đo cùng mã và test ra lines 95,91 / statements 94,47 / functions 98,08 / branches 88,81, dưới ngưỡng hiện tại; cần người dùng quyết (Mitigation: patch lưu ở .harnix/tmp/major/vitest5.patch)
- **tsdown-blocked** (high) — Cài tsdown bị EPERM: file trong kho pnpm bị từ chối truy cập dù ACL cho phép, nghi phần mềm bảo vệ máy chặn (Mitigation: không lách, chờ người dùng xử lý)

## Evidence

- skipped (2026-12-24 17:28:04 +07:00): Task contract revised at persisted replan: Người dùng chọn đặt lại ngưỡng vì vitest 5 đếm cùng mã và test thấp hơn
- skipped (2026-12-24 17:28:21 +07:00): Task contract revised at persisted replan: File cấu hình build đổi tên từ tsup.config.ts sang tsdown.config.ts
- skipped (2026-12-24 17:28:22 +07:00): Task contract revised at persisted replan: File cấu hình build đổi tên từ tsup.config.ts sang tsdown.config.ts
- `chk-pack` — pass (2026-12-24 17:28:28 +07:00): pnpm pack:check — exit 0
- `chk-floor` — pass (2026-12-24 17:28:52 +07:00): node scripts/smoke-node-floor.mjs — exit 0
- `chk-gates` — pass (2026-12-24 17:29:03 +07:00): pnpm test:gates — exit 0
- `check-lint` — pass (2026-12-24 17:29:32 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-24 17:31:43 +07:00): pnpm test — exit 0
- `check-typecheck` — pass (2026-12-24 17:31:50 +07:00): pnpm typecheck — exit 0
