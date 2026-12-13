# Audit đo mức dùng từng lệnh, cờ và tool; sửa ci và cảnh báo correlate

- **ID:** 20261212-215807-audit-command-use
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-12 21:58:07 +07:00
- **Updated:** 2026-12-13 20:28:11 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Báo cáo audit cho biết lệnh, cờ workflow và tool nào đã được gọi hay chưa, và bỏ hai điểm dễ đọc sai của khoảng ci và --correlate.

## Relevant paths

- `AGENTS.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `scripts/audit/catalog.mjs`
- `scripts/audit/metrics/cli.mjs`
- `scripts/audit/metrics/correlate.mjs`
- `scripts/audit/rates.mjs`
- `scripts/audit/run.mjs`
- `test/workflow/audit/catalog-drift.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +4 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +18 / -0 |
| `scripts/audit/metrics/cli.mjs` | modified | +23 / -0 |
| `scripts/audit/metrics/correlate.mjs` | modified | +24 / -0 |
| `scripts/audit/rates.mjs` | modified | +5 / -2 |
| `scripts/audit/report.mjs` | modified | +15 / -0 |
| `scripts/audit/run.mjs` | modified | +7 / -3 |
| `scripts/audit/use.mjs` | added | - |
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
| `test/workflow/audit/catalog-drift.test.ts` | modified | +3 / -1 |
| `test/workflow/audit/correlate.test.ts` | modified | +34 / -1 |
| `test/workflow/audit/rates-wilson.test.ts` | modified | +14 / -0 |
| `test/workflow/audit/use-block.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Báo cáo của mỗi agent có khối use gồm số lần gọi theo từng lệnh public, từng cờ workflow và từng tool của harnix tool (tên lấy từ danh mục đóng scripts/audit/catalog.mjs, mục chưa dùng vẫn hiện số 0), kèm danh sách unused; chỉ có số đếm, không có lệnh, đường dẫn hay tham số.
- [x] `ac-2` (met): Danh mục catalog.mjs liệt kê đủ 13 tool của harnix tool và test catalog-drift chặn khi danh sách lệch với registry; test privacy xác nhận khối use không chứa chuỗi ngoài danh mục.
- [x] `ac-3` (met): wilsonInterval trả null khi n lớn hơn d nên replanSavesPerFinish và epicMembersPerCommand có ci null và withinNoise false; test ghim 32/7 và 14/4.
- [x] `ac-4` (met): Mỗi reference trong correlate có mảng warnings nêu nhóm dưới 5 session hoặc hai nhóm loaded trùng hoàn toàn, và AGENT_USAGE_AUDIT.md nêu rằng correlate chỉ là tương quan.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-13 20:27:32 +07:00)
- [x] `chk-audit` (focused): Test audit gồm use, catalog, ci và correlate — pass (2026-12-13 20:24:22 +07:00)

## Decisions

- **d-scope** — Đếm theo danh mục đóng, không in lệnh hay tham số; 0 lần dùng trong mẫu nhỏ không có nghĩa là vô dụng, chỉ có ý nghĩa sau vài chục session.
  - _Why:_ Giữ nguyên tắc riêng tư của audit và tránh kết luận từ mẫu nhỏ.

## Evidence

- `chk-audit` — pass (2026-12-13 20:24:22 +07:00): pnpm vitest run test/workflow/audit — exit 0
- `check-suite` — pass (2026-12-13 20:27:32 +07:00): pnpm test — exit 0
