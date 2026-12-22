# Sửa bộ đo audit cho hook PreToolUse và đọc file Antigravity

- **ID:** 20261222-132502-fix-agent-usage-audit-counting
- **Mode:** lite
- **Epic:** 20261222-132500-usage-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-22 13:25:02 +07:00
- **Updated:** 2026-12-22 15:58:36 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

Sửa bộ đo audit cho hook PreToolUse và đọc file Antigravity

## Relevant paths

- `CHANGELOG.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `package.json`
- `scripts/audit/adapters/antigravity.mjs`
- `scripts/audit/adapters/claude.mjs`
- `scripts/audit/metrics/compliance.mjs`
- `test/workflow/audit/**`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +2 / -0 |
| `docs/prompts/agent-usage-audit-and-refactor.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/adapters/antigravity.mjs` | modified | +1 / -1 |
| `scripts/audit/adapters/claude.mjs` | modified | +16 / -3 |
| `scripts/audit/metrics/compliance.mjs` | modified | +10 / -1 |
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
| `test/workflow/audit/usage-counting.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Audit đếm đúng 1 cho một lần hook Harnix `PreToolUse` có `content` rỗng và chữ nằm ở `stdout`, kể cả khi có thêm bản ghi `hook_additional_context`; hook của công cụ khác hoặc `stdout` hỏng đếm 0 và không báo lỗi
- [x] `ac-2` (met): Hai lần `read_file` của Antigravity trên hai dải dòng khác nhau không bị tính là đọc lặp hay đọc cả file
- [x] `ac-3` (met): `docs/AGENT_USAGE_AUDIT.md` ghi rõ số đo hook và đọc file cũ không so trực tiếp được với số mới
- [x] `ac-4` (met): Audit chỉ đếm một lần sửa nghĩa vụ là replan khi task đã qua `planning`; sửa có `--reason` lúc còn `planning` đếm 0, và `docs/AGENT_USAGE_AUDIT.md` ghi số replan cũ không so được

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-22 15:58:03 +07:00)
- [x] `chk-audit` (focused): Test bộ đo audit — pass (2026-12-22 15:55:22 +07:00)
- [x] `check-lint` (full): Lint và định dạng — pass (2026-12-22 15:58:34 +07:00)

## Evidence

- `chk-audit` — pass (2026-12-22 15:55:22 +07:00): pnpm exec vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-22 15:58:03 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-22 15:58:34 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
