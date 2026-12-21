# Bổ sung details cho --help của knowledge, find-polluter và run-summary

- **ID:** 20261219-221950-tool-help-details-process-tools
- **Mode:** lite
- **Follow-up of:** 20261219-215356-ui-check-tool-discoverability
- **Status:** completed/finishing
- **Created:** 2026-12-19 22:19:50 +07:00
- **Updated:** 2026-12-21 21:43:10 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 1 | r-claims: low |

## Goal

Agent biết hình dạng stdin của knowledge save, cú pháp find-polluter và ý nghĩa mã thoát của run-summary ngay từ harnix tool <tên> --help, không cần đọc mã nguồn.

## Relevant paths

- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `src/core/tools`
- `test/unit/core/tools`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/tools/find-polluter.ts` | modified | +8 / -0 |
| `src/core/tools/knowledge.ts` | modified | +6 / -0 |
| `src/core/tools/run-summary.ts` | modified | +6 / -0 |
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
| `test/unit/core/tools/help.test.ts` | modified | +39 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool knowledge --help có details nêu lệnh mẫu cho save, list, remove, hình dạng JSON báo cáo scout đọc từ stdin và mã thoát, đúng với mã nguồn src/core/knowledge và src/core/tools/knowledge.ts.
- [x] `ac-2` (met): harnix tool find-polluter --help và harnix tool run-summary --help có details với lệnh mẫu chạy được, định dạng đối số và ý nghĩa mã thoát (run-summary lấy mã của lệnh con), đúng với mã nguồn.
- [x] `ac-3` (met): Tool nào có details thì test kiểm tra example bắt đầu bằng harnix tool, và danh mục không tên vẫn không mang details; README, docs/HARNIX_PRD.md, CHANGELOG và phiên bản được đồng bộ một lần; pnpm test:gates và pnpm test xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-21 21:42:14 +07:00)
- [x] `chk-details` (focused): details của knowledge, find-polluter, run-summary — pass (2026-12-21 21:39:22 +07:00)
- [x] `chk-gates` (focused): Cổng hợp đồng: skill, ngân sách token, docs — pass (2026-12-21 21:39:36 +07:00)
- [x] `check-static` (full): Lint và typecheck tĩnh — pass (2026-12-21 21:42:53 +07:00)

## Decisions

- **d-scope** — Chỉ knowledge, find-polluter, run-summary; không thêm details cho guard, redact, text-check, port-who, precommit vì đối số tự giải thích; không đổi mã thoát hay hành vi tool.
  - _Why:_ details tốn token và chỉ có giá trị khi hình dạng đầu vào hoặc mã thoát không đoán được; kế thừa quyết định của task trước.
- **trace-exercise-details** — mode: full. Bản build: --help của knowledge, find-polluter, run-summary có details; find-polluter chạy thật với lệnh mẫu trả ok.
  - _Why:_ Chạy thật thay check exercise.

## Residual risks

- **r-claims** (low) — details là lời khẳng định về hành vi (đầu vào stdin, mã thoát) nên sai lệch với mã nguồn sẽ gây hiểu nhầm. (Mitigation: Đọc mã nguồn từng tool trước khi viết và chạy thật --help cùng một lệnh mẫu trên bản build ở bước verify.)

## Evidence

- `chk-details` — pass (2026-12-21 21:39:22 +07:00): pnpm exec vitest run test/unit/core/tools — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-21 21:39:36 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-21 21:42:14 +07:00): pnpm test — exit 0
- `check-static` — pass (2026-12-21 21:42:53 +07:00): pnpm lint — exit 0
