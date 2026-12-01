# Hạn chế epic chia quá nhiều member nhỏ

- **ID:** 20261201-100337-limit-epic-member-fragmentation
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-01 10:03:37 +07:00
- **Updated:** 2026-12-01 11:02:49 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |

## Goal

Ngăn agent tạo epic với nhiều member Lite nhỏ cùng loại: biến quy tắc gộp thành điều kiện MUST kèm trần mặc định, và thêm advisory khi init-epic có quá nhiều member

## Relevant paths

- `src/core/workflow`
- `src/skills/harnix-plan`
- `test/unit/core/workflow`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -2 |
| `package.json` | modified | +1 / -1 |
| `src/commands/workflow-lifecycle-handlers.ts` | modified | +2 / -0 |
| `src/core/workflow/epic-size-advisory.ts` | added | - |
| `src/core/workflow/index.ts` | modified | +1 / -0 |
| `src/core/workflow/skill-hints.ts` | modified | +8 / -0 |
| `src/core/workflow/transition-advisories.ts` | modified | +27 / -2 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-plan/references/epic.md` | modified | +4 / -4 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/workflow/index.test.ts` | modified | +1 / -0 |
| `test/unit/core/workflow/init-epic.test.ts` | modified | +10 / -0 |
| `test/unit/core/workflow/skill-hints.test.ts` | modified | +12 / -0 |
| `test/unit/core/workflow/transition-advisories.test.ts` | modified | +27 / -1 |
| `test/workflow/must-load-triggers.test.ts` | modified | +4 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): harnix-plan SKILL có điều kiện MUST nạp reference epic và gộp member cùng module, cùng loại, cùng một check trước khi tạo epic; reference epic nêu mặc định 2 đến 4 member và chỉ vượt 4 khi nêu lý do (hợp đồng, rủi ro hoặc thứ tự khác nhau); không nâng trần token
- [x] `ac-2` (met): harnix workflow --init-epic với hơn 4 member (kể cả --dry-run) in một notice trên stderr gợi ý gộp member cùng loại vào một task có nhiều tiêu chí; không đổi exit code, JSON hay TaskRecord
- [x] `ac-3` (met): Quy tắc epic: từ 3 task liên quan trở lên bắt buộc tạo epic; 2 task liên quan dùng --follow-up và không tạo epic, trừ hai ngoại lệ tạo epic cho cả 2 task: người dùng yêu cầu liên kết vào sáng kiến lớn hơn, hoặc hai task phải ra cùng một bản phát hành và một lượt review; trước khi tạo epic phải thử gộp member cùng module, cùng loại, cùng một check; reference epic, harnix-plan SKILL, AGENTS.md, README, PRD và workflow nêu cùng ngưỡng; --init-epic vẫn nhận tối thiểu 2 member về mặt kỹ thuật
- [x] `ac-4` (met): Khi chuyển ready/ready sang in_progress/implementing mà relevantPaths trỏ tới file đã tồn tại trong repo, hệ thống in một notice trên stderr nhắc nạp harnix skill harnix-implement --reference brownfield (và advisories của --dry-run); chỉ mang tính thông tin, không đổi exit code, JSON hay TaskRecord, im lặng khi relevantPaths rỗng hoặc chỉ gồm file mới; và dòng nhắc review trước finish được giữ nguyên

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-01 11:02:41 +07:00)
- [x] `chk-advisory` (focused): Test advisory init-epic — pass (2026-12-01 10:59:45 +07:00)
- [x] `chk-gates` (focused): Test gates hợp đồng và ngân sách token — pass (2026-12-01 10:59:57 +07:00)
- [x] `chk-hints` (focused): Test skill-hints brownfield — pass (2026-12-01 10:59:40 +07:00)

## Evidence

- skipped (2026-12-01 10:05:03 +07:00): Task contract revised at persisted replan: Người dùng quyết định ngưỡng epic là 3 task, 2 task dùng follow-up
- skipped (2026-12-01 10:09:47 +07:00): Task contract revised at persisted replan: Người dùng chốt ngưỡng 3 task kèm hai ngoại lệ
- skipped (2026-12-01 10:31:00 +07:00): Task contract revised at persisted replan: Người dùng yêu cầu nhắc nạp brownfield đúng lúc vì audit cho thấy 0/3 trigger được nạp trước
- skipped (2026-12-01 10:31:01 +07:00): Task contract revised at persisted replan: Thêm check cho ac-4
- `chk-advisory` — pass (2026-12-01 10:59:45 +07:00): pnpm exec vitest run test/unit/core/workflow/init-epic.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-01 10:59:57 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-hints` — pass (2026-12-01 10:59:40 +07:00): pnpm exec vitest run test/unit/core/workflow/skill-hints.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-01 11:02:41 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
