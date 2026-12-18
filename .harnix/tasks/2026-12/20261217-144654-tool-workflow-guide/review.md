# Guide dùng tool đóng gói theo từng giai đoạn workflow

- **ID:** 20261217-144654-tool-workflow-guide
- **Mode:** full
- **Epic:** 20261217-144318-asset-review-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-17 14:46:54 +07:00
- **Updated:** 2026-12-18 08:00:35 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Thêm reference nêu lúc nào agent phải chạy tool nào (precommit, text-check, redact, run-summary, with-server, port-who, env-check, peek, skill-scan) ở plan, implement, verify để agent tự dùng.

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +17 / -0 |
| `README.md` | modified | +86 / -32 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/prompts/asset-intake-review.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +2 / -0 |
| `src/core/doctor/skill-content-rules.ts` | modified | +3 / -2 |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/run-summary.ts` | modified | +23 / -3 |
| `src/core/tools/skill-scan.ts` | added | - |
| `src/core/tools/text-check.ts` | modified | +6 / -1 |
| `src/skills/catalog.ts` | modified | +2 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +3 / -2 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-verify/references/tools.md` | added | - |
| `test/integration/commands/skills.test.ts` | modified | +1 / -0 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/core/tools/run-summary.test.ts` | modified | +21 / -0 |
| `test/unit/core/tools/skill-scan.test.ts` | added | - |
| `test/unit/core/tools/text-check.test.ts` | modified | +36 / -0 |
| `test/unit/skills/catalog.test.ts` | modified | +1 / -0 |
| `test/workflow/tool-guide.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Có reference harnix-verify tools ánh xạ giai đoạn workflow sang tool đóng gói (lệnh, khi nào chạy, đầu ra cần đọc), tối đa một trang trong trần 1200 token; SKILL.md của harnix-implement và harnix-verify mỗi nơi có đúng một dòng trỏ tới nó và vẫn dưới trần token.
- [x] `ac-2` (met): Test hợp đồng bảo đảm mọi tool trong registry được reference nhắc đến hoặc nằm trong danh sách ngoại lệ có lý do; README, PRD, CHANGELOG và phiên bản đồng bộ.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-18 08:00:27 +07:00)
- [x] `chk-gates` (focused): Kiểm thử hợp đồng nhanh — pass (2026-12-17 17:11:17 +07:00)

## Evidence

- `chk-gates` — pass (2026-12-17 17:11:17 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-18 08:00:27 +07:00): pnpm test — exit 0 _(3 earlier reruns not shown; see task.json for full history)_
