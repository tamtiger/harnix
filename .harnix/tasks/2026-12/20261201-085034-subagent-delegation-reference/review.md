# Reference ủy quyền subagent tiết kiệm token

- **ID:** 20261201-085034-subagent-delegation-reference
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-01 08:50:34 +07:00
- **Updated:** 2026-12-01 09:01:04 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 1/1 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Thêm reference tùy chọn, trung lập model về việc ủy quyền việc đọc/tìm/tóm tắt cho subagent rẻ hơn để tiết kiệm token, vào harnix-implement

## Relevant paths

- `CHANGELOG.md`
- `src/skills/harnix-implement`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -1 |
| `src/skills/catalog.ts` | modified | +2 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/references/delegation.md` | added | - |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/integration/commands/skills.test.ts` | modified | +1 / -0 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/skills/catalog.test.ts` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Skill harnix-implement có reference delegation (trong trần token), mô tả ủy quyền tùy chọn trung lập model: việc đọc/tìm/tóm tắt cho model rẻ, việc kiến trúc/bảo mật/debug phức tạp do agent chính làm, brief gồm mục tiêu/phạm vi/định dạng/read-only, agent chính tự kiểm chứng kết luận quan trọng, không thêm schema hay cơ chế memory

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-01 09:00:59 +07:00)
- [x] `chk-gates` (focused): Test gates hợp đồng (budget, reference audit, docs) — pass (2026-12-01 08:58:50 +07:00)

## Decisions

- **delegation-neutral** — Reference delegation tùy chọn, không gắn tên model, không bắt buộc subagent, không thêm memory mới
  - _Why:_ PRD và workflow quy định single-agent capable, cấm mandatory subagent, cấm global memory; policy gốc gắn cứng model và Kiro Memory nên bị bỏ phần đó

## Evidence

- `chk-gates` — pass (2026-12-01 08:58:50 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-01 09:00:59 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
