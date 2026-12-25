# Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task

- **ID:** 20261225-094155-spec-and-skills-reach-agents
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-25 09:41:55 +07:00
- **Updated:** 2026-12-25 11:48:25 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 2 | r-injection: medium, r-trust-label: low |

## Goal

Guide, skill dự án và luật đã duyệt tới được agent ở cả việc nhỏ không có task; gợi ý skill hiểu tiếng Việt; bỏ một ngõ cụt ở planning

## Relevant paths

- `src/commands/internal-context.ts`
- `src/commands/skills-suggest.ts`
- `src/core/context/**`
- `src/core/journal/learned-blocks.ts`
- `src/core/tools/run-summary.ts`
- `src/core/workflow/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +2 / -2 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +3 / -1 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/commands/internal-context.ts` | modified | +5 / -1 |
| `src/commands/skills-suggest.ts` | modified | +5 / -1 |
| `src/core/context/spec-pointers.ts` | added | - |
| `src/core/journal/learned-blocks.ts` | modified | +15 / -2 |
| `src/core/journal/learned-spec.ts` | modified | +5 / -0 |
| `src/core/tools/run-summary.ts` | modified | +6 / -1 |
| `src/core/workflow/init-task.ts` | modified | +2 / -0 |
| `src/core/workflow/obligations.ts` | modified | +24 / -4 |
| `src/core/workflow/preflight.ts` | modified | +3 / -10 |
| `src/core/workflow/skill-hints.ts` | modified | +14 / -4 |
| `src/core/workflow/technique-triggers.ts` | modified | +66 / -5 |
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
| `test/integration/commands/learning.test.ts` | modified | +1 / -1 |
| `test/unit/commands/skills-suggest.test.ts` | modified | +36 / -0 |
| `test/unit/core/context/spec-pointers.test.ts` | added | - |
| `test/unit/core/journal/learned-blocks.test.ts` | modified | +14 / -6 |
| `test/unit/core/journal/learned-promote.test.ts` | modified | +1 / -1 |
| `test/unit/core/tools/run-summary.test.ts` | modified | +14 / -0 |
| `test/unit/core/workflow/init-task.test.ts` | modified | +12 / -1 |
| `test/unit/core/workflow/save.test.ts` | modified | +42 / -1 |
| `test/unit/core/workflow/technique-triggers.test.ts` | modified | +16 / -7 |
| `test/workflow/internal-context-knowledge.test.ts` | modified | +36 / -1 |
| `test/workflow/skill-routing-cases.json` | modified | +1 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Trong project đã khởi tạo mà không có task active, hook context nêu các guide đang có, tên skill dự án và luật đã duyệt trong learned.md, trong tối đa 600 ký tự và chỉ gửi một lần mỗi phiên; project không có các file đó thì không thêm gì
- [x] `ac-2` (met): Khi có task active, hook context nêu thêm skill dự án; các phần đang có giữ nguyên
- [x] `ac-3` (met): Luật được duyệt bằng harnix learning --promote --apply ghi vào learned.md với nhãn đã duyệt, không còn chữ Proposed hay CANDIDATE; learned.md cũ vẫn đọc, gỡ và kiểm trùng được mà không phải sửa tay
- [x] `ac-4` (met): harnix workflow --init in các skill kỹ thuật phù hợp với title và goal vừa tạo, bằng cùng bộ từ khóa với harnix skill --suggest và preflight
- [x] `ac-5` (met): Với bộ 12 câu tiếng Việt và 6 câu tiếng Anh của lần chạy thứ 3, skill đúng đứng đầu ở ít nhất 16 câu, và câu không liên quan không gợi ý skill nào
- [x] `ac-6` (met): Task ở planning đã có bằng chứng của một check vẫn thêm được tiêu chí và check còn thiếu để qua cổng ready; check đã pass và tiêu chí của nó không sửa được
- [x] `ac-7` (met): harnix tool run-summary không coi dòng tổng kết có số lỗi bằng 0 là dòng lỗi
- [x] `ac-8` (met): Phiên bản là 3.1.0-dev.3, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-25 11:43:09 +07:00)
- [x] `chk-context` (focused): Spec tới agent qua hook — pass (2026-12-25 11:40:20 +07:00)
- [x] `chk-learned` (focused): Nhãn của luật đã duyệt — pass (2026-12-25 11:40:23 +07:00)
- [x] `chk-suggest` (focused): Gợi ý skill và run-summary — pass (2026-12-25 11:40:54 +07:00)
- [x] `chk-planning` (focused): Không kẹt khi chạy check ở planning — pass (2026-12-25 11:40:33 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh — pass (2026-12-25 11:40:44 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-25 11:43:44 +07:00)
- [x] `chk-types` (full): Kiểm kiểu — pass (2026-12-25 11:43:53 +07:00)

## Decisions

- **trace-door** — Hoàn tác bằng một lần revert; learned.md theo nhãn mới vẫn phải đọc được bằng bộ đọc cũ.
  - _Why:_ Bộ đọc nhận khối theo marker và Statement-JSON, không theo nhãn.
- **spec-pointer** — Hook chỉ đường tới spec khi không có task, thay vì ép tạo task hay chép nội dung spec vào khối luôn nạp.
  - _Why:_ Người dùng muốn việc nhỏ không tạo task. Trong thử nghiệm, luật ở guide được theo 4/4 phiên khi có dòng chỉ đường và 0/4 khi không có.

## Residual risks

- **r-injection** (medium) — Tên và mô tả skill dự án là nội dung repo nên có thể chèn lệnh vào hook. Giảm thiểu: chỉ in tên đã qua kiểm slug ở phần chữ cố định, mô tả và luật nằm trong khung không tin cậy và qua bộ lọc hiện có. Dừng: nếu phải bỏ bộ lọc để test xanh thì quay lại planning.
- **r-trust-label** (low) — Bỏ nhãn CANDIDATE có thể làm agent tin quá mức một khối bị sửa tay. Giảm thiểu: vẫn qua passesSafetyScreen và khung dữ liệu của hook. Dấu hiệu: test learned-spec về khối bị sửa tay đỏ.

## Evidence

- `chk-context` — pass (2026-12-25 11:40:20 +07:00): pnpm exec vitest run test/unit/core/context test/unit/commands/internal-context.test.ts test/workflow/internal-context-hooks.test.ts test/workflow/internal-context-knowledge.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-learned` — pass (2026-12-25 11:40:23 +07:00): pnpm exec vitest run test/unit/core/journal/learned-blocks.test.ts test/unit/core/journal/learned-promote.test.ts test/unit/core/journal/learned-spec.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-suggest` — pass (2026-12-25 11:40:54 +07:00): pnpm exec vitest run test/unit/commands/skills-suggest.test.ts test/unit/core/workflow/preflight.test.ts test/unit/core/workflow/init-task.test.ts test/unit/core/tools — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-planning` — pass (2026-12-25 11:40:33 +07:00): pnpm exec vitest run test/unit/core/workflow/obligations.test.ts test/unit/core/workflow/save.test.ts test/unit/core/workflow/run-check.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-25 11:40:44 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-25 11:43:09 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-25 11:43:44 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-25 11:43:53 +07:00): pnpm typecheck — exit 0
