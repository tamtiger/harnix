# text-check phát hiện ký tự vô hình (zero-width, bidi, Unicode tag)

- **ID:** 20261217-143825-text-check-invisible-characters
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-17 14:38:25 +07:00
- **Updated:** 2026-12-17 15:06:41 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 3/3 passed |

## Goal

harnix tool text-check báo ký tự vô hình có thể giấu chỉ thị trong file markdown, skill hay rule, dùng chung bộ khoảng ký tự với quét skill của doctor.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/prompts/asset-intake-review.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/core/doctor/skill-content-rules.ts` | modified | +3 / -2 |
| `src/core/tools/text-check.ts` | modified | +6 / -1 |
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
| `test/unit/core/tools/text-check.test.ts` | modified | +36 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool text-check báo rule invisible-character kèm file:line cho ký tự zero-width (U+200B, U+200C), điều khiển bidi, word joiner U+2060 và khối Unicode tag; bộ khoảng ký tự dùng chung với quét skill của doctor, không khai báo lại.
- [x] `ac-2` (met): text-check không báo ZWJ giữa emoji hay U+FE0F, BOM ở đầu file vẫn chỉ báo rule bom, còn BOM giữa file bị báo là invisible-character.
- [x] `ac-3` (met): Tóm tắt tool, CHANGELOG và phiên bản (patch) phản ánh rule mới; kiểm thử hợp đồng nhanh của dự án vẫn xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-17 15:06:20 +07:00)
- [x] `chk-text-check` (focused): Unit test text-check — pass (2026-12-17 14:41:32 +07:00)
- [x] `chk-gates` (focused): Kiểm thử hợp đồng nhanh — pass (2026-12-17 14:59:44 +07:00)

## Evidence

- `chk-text-check` — pass (2026-12-17 14:41:32 +07:00): pnpm exec vitest run test/unit/core/tools/text-check.test.ts — exit 0
- `chk-gates` — pass (2026-12-17 14:59:44 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-17 15:06:20 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
