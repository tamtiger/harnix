# Bỏ ngoại lệ 2 task cùng bản phát hành khỏi luật epic

- **ID:** 20261215-151136-epic-threshold-three-only
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-15 15:11:36 +07:00
- **Updated:** 2026-12-15 15:15:20 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 2/2 passed |

## Goal

Luật epic chỉ còn một ngưỡng: từ 3 task liên quan trở lên (hoặc người dùng yêu cầu liên kết với sáng kiến lớn hơn); 2 task liên quan dùng --follow-up. Gỡ ngoại lệ '2 task ra cùng một bản phát hành' còn sót ở AGENTS.md, docs/HARNIX_WORKFLOW.md và reference epic.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/skills/harnix-plan/references/epic.md`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/epic.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): AGENTS.md, docs/HARNIX_WORKFLOW.md và src/skills/harnix-plan/references/epic.md không còn cụm ngoại lệ về 2 task phải ra cùng một bản phát hành và một lượt review; ngưỡng bắt buộc tạo epic là từ 3 task liên quan trở lên hoặc khi người dùng yêu cầu liên kết với sáng kiến lớn hơn, còn 2 task liên quan khác dùng --follow-up
- [x] `ac-2` (met): Các test hợp đồng nhanh (pnpm run test:gates) thoát mã 0 sau khi sửa, gồm docs-task-contract, skill-sources, instruction-budget; reference epic không vượt trần token

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-15 15:15:06 +07:00)
- [x] `check-gates` (focused): Cổng hợp đồng nhanh: tài liệu, skill, ngân sách token — pass (2026-12-15 15:12:17 +07:00)

## Decisions

- **d-user** — Người dùng quyết định 2026-12-15: 2 task liên quan dùng --follow-up, chỉ từ 3 task trở lên mới tạo epic; không còn ngoại lệ cùng bản phát hành. CHANGELOG v2.41.5 từng ghi ngoại lệ này có chủ ý, nhưng yêu cầu mới của người dùng thay thế.
  - _Why:_ Quyết định của người dùng trong phiên; AGENTS.md:103 là bản gốc còn sót.
- **d-scope** — Chỉ sửa chữ của luật ở ba nơi còn sót (AGENTS.md:103, docs/HARNIX_WORKFLOW.md:313, epic.md:3). Không đổi mã: --init-epic vẫn nhận từ 2 member, và advisory task-cluster đã dùng ngưỡng 3 task (TASK_CLUSTER_MIN_OTHERS = 2 cộng task mới).
  - _Why:_ Giữ phạm vi nhỏ; hành vi CLI không nằm trong yêu cầu.

## Evidence

- `check-gates` — pass (2026-12-15 15:12:17 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-15 15:15:06 +07:00): pnpm test — exit 0
