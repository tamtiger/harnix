# Thêm reference scenario-dimensions vào harnix-verification-gap

- **ID:** 20261215-151535-scenario-dimensions-reference
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-15 15:15:35 +07:00
- **Updated:** 2026-12-15 15:31:27 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 2/2 passed |
| Residual risks | 1 | r-exercise: low |

## Goal

Bổ sung bảng chiều tình huống rút từ ý tưởng ak-scenario vào harnix-verification-gap, tầng kịch bản bên trên boundary giá trị đã có

## Relevant paths

- `CHANGELOG.md`
- `src/skills/catalog.ts`
- `src/skills/harnix-verification-gap`
- `src/templates/harnix/token-budgets.json`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -1 |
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
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-verification-gap/references/scenario-dimensions.md` | added | - |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/technique-skills.ts` | modified | +2 / -0 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/skills/technique-skills.test.ts` | modified | +1 / -1 |
| `test/workflow/review-verify-wording.test.ts` | modified | +35 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): harnix-verification-gap có reference scenario-dimensions: bảng chiều tình huống (loại người dùng, thời điểm/đồng thời, quy mô, chuyển trạng thái, lỗi dây chuyền, phân quyền, toàn vẹn dữ liệu, tích hợp, tuân thủ, nghiệp vụ) tự viết lại bằng ngôn ngữ Harnix, mỗi chiều có ví dụ cụ thể, kèm quy tắc chọn chiều liên quan và dừng khi không còn kịch bản mới; không chép văn bản AgentKit
- [x] `ac-2` (met): SKILL.md của harnix-verification-gap có đúng một dòng trỏ tới reference mới bằng lệnh harnix skill harnix-verification-gap --reference scenario-dimensions, và lệnh đó in ra nội dung reference khi chạy bằng bản build mới
- [x] `ac-3` (met): pnpm run test:gates thoát với mã 0 sau khi thêm reference, nghĩa là reference nằm trong trần token của token-budgets.json (không nâng trần) và không có tên skill, reference hay cờ nào bị trỏ sai

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-15 15:29:07 +07:00)
- [x] `check-gates` (focused): Cổng hợp đồng nhanh: skill, reference, ngân sách token — pass (2026-12-15 15:26:00 +07:00)

## Decisions

- **d-source** — Nguồn ý tưởng: bảng 12 chiều của ak-scenario (SKILL.md:52-69, đã đọc trực tiếp). Chỉ lấy ý tưởng, tự viết lại; Harnix đã có boundary giá trị ở verification-blindspots.md:11-16 nên reference mới chỉ thêm tầng kịch bản.
  - _Why:_ UPSTREAM_MAPPING ghi AgentKit là ý tưởng, không chép; tránh trùng nội dung với blindspots.
- **d-version** — Task đơn lẻ bump patch một lần qua pnpm version:sync (2.46.5, sau 2.46.4 của task sửa luật epic) kèm CHANGELOG, trước verifying.
  - _Why:_ Chính sách phiên bản trong AGENTS.md: task standalone bump patch.
- **d-scope** — Không thêm skill, lệnh hay cờ mới; chỉ một reference markdown và một dòng trỏ trong SKILL.md. Nếu vượt trần token thì rút gọn nội dung, không nâng trần.
  - _Why:_ Trần token chỉ chặn tăng (token-budgets.json).
- **d-assumptions** — Đã kiểm phiên này (validated): chưa có reference scenario-dimensions (harnix-verification-gap/references chỉ có verification-blindspots.md). Chưa biết (unknown, tác động thấp): trần token còn dư bao nhiêu; vượt thì rút gọn nội dung.
  - _Why:_ Checklist ready-review: liệt kê giả định.
- **trace-exercise** — Chạy tay bản build mới: node dist/cli.js skill harnix-verification-gap --reference scenario-dimensions --raw in nội dung reference và kết thúc bằng dòng -- end of skill --; lint và typecheck thoát 0. Review đọc lại diff theo ba lens Source, Tests, Docs vs code; hai test mã hoá số file Codex (66 thành 67) và danh sách reference technique được cập nhật vì hợp đồng đổi có chủ ý.
  - _Why:_ Đóng rủi ro r-exercise: không có check exercise bắt buộc cho bề mặt skill.

## Residual risks

- **r-exercise** (low) — Không có check exercise chạy lệnh đã build: reference chỉ được kiểm bằng test:gates. Khi implement phải chạy tay harnix skill harnix-verification-gap --reference scenario-dimensions bằng bản build mới và ghi vào evidence.

## Evidence

- `check-gates` — pass (2026-12-15 15:26:00 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-15 15:29:07 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
