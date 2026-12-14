# Pipeline hiểu mã nguồn phân tầng: scout rẻ ghi tri thức có bằng chứng, model mạnh suy luận

- **ID:** 20261214-101821-tiered-code-understanding
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-14 10:18:21 +07:00
- **Updated:** 2026-12-14 10:33:12 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 3 | scout-cache-unenforced: low, scout-token-ceiling: low, scout-exercise-code-only: low |

## Goal

Biến việc uỷ thác đọc mã cho model rẻ từ lời khuyên dạng văn xuôi thành quy trình có báo cáo cấu trúc, có bằng chứng truy ngược được về mã nguồn, có kho tri thức module cục bộ gắn commit và đo được chi phí, mà không thêm daemon, mạng hay bộ nhớ toàn cục.

## Relevant paths

- `CHANGELOG.md`
- `src/skills/harnix-plan/references/delegation.md`
- `test/workflow/scout-report-reference.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +22 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/workflow/scout-report-reference.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Reference delegation định nghĩa mẫu báo cáo scout có cấu trúc gồm module, responsibilities, dependencies, entry points, evidence dạng file:line và symbol, uncertainties, confidence và commitSha, tách fact khỏi inference; một test ghim các trường này.
- [x] `ac-2` (met): Reference delegation quy ước kho tri thức cục bộ tại .harnix/cache/knowledge/<module>.json (cache git-ignored, tái tạo được, không phải evidence hay quyết định), mỗi mục gắn commitSha và danh sách đường dẫn nguồn, kèm quy tắc stale: git diff --name-only <commitSha> trên các đường dẫn đó có kết quả, hoặc không có Git, thì phải đọc lại nguồn.
- [x] `ac-3` (met): Mỗi mục tri thức có evidence mở lại được bằng harnix repo-map --outline --symbol --body; summary không bao giờ thay thế mã nguồn và quy tắc này nằm trong skill được ghim bằng test.
- [x] `ac-4` (met): Reference delegation nêu cách đo thử trên 10 đến 20 task thật bằng số đếm sẵn có của audit (mainBulkReads, repeatedReads, childRepoMapShare) cùng tổng token hai model và điều kiện thành công, không thêm mã đo mới ở mức nhẹ này.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-14 10:33:05 +07:00)
- [x] `chk-scout-reference` (focused): Test ghim mẫu báo cáo scout, quy ước cache tri thức, quy tắc summary là bản đồ và cách đo trong reference delegation — pass (2026-12-14 10:30:03 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: ngân sách token, kiểm tra tham chiếu skill, cấu trúc test — pass (2026-12-14 10:30:16 +07:00)
- [x] `check-lint` (full): Lint và định dạng chỉ-đọc cho test mới — pass (2026-12-14 10:30:42 +07:00)

## Decisions

- **scout-light-cache** — Mức nhẹ: cache tri thức là git-ignored tại .harnix/cache/knowledge, chỉ là quy ước trong reference delegation, không thêm lệnh public hay mã đo mới.
  - _Why:_ Người dùng chọn 2026-12-14; bài nguồn khuyên thử nghiệm nhỏ trước; lệnh public mới buộc đổi PRD và hợp đồng đóng băng.
- **trace-door** — Cửa hai chiều: chỉ đổi Markdown của skill và một test, một lần revert khôi phục toàn bộ; vẫn Full vì chạm bề mặt skill và có bump phiên bản.
  - _Why:_ Pass một-chiều của pre-ready-risk.

## Residual risks

- **scout-cache-unenforced** (low) — Cache chỉ là quy ước nên agent có thể dùng mục cũ mà không kiểm stale; giảm thiểu bằng quy tắc git diff trong reference và số đo thử, nâng thành công cụ nếu số đo cho thấy đáng.
- **scout-token-ceiling** (low) — Premortem: phần thêm làm delegation vượt trần 1200 token. Tripwire: pnpm test:gates đỏ ở ngân sách token. Mitigation: rút chữ. Stop condition: cần nâng trần thì dừng và replan, không nâng.
- **scout-exercise-code-only** (low) — Đã chạy thật harnix skill qua dist/cli.js và thấy nội dung mới, nhưng chưa thử một lượt scout thật với model rẻ; mẫu JSON chưa được kiểm trên subagent.

## Evidence

- `chk-scout-reference` — pass (2026-12-14 10:30:03 +07:00): pnpm exec vitest run test/workflow/scout-report-reference.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-14 10:30:16 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-14 10:33:05 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-14 10:30:42 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
