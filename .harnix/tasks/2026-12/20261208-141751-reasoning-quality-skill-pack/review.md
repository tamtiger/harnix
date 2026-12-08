# Gói chất lượng review, debug và lập kế hoạch trong skill

- **ID:** 20261208-141751-reasoning-quality-skill-pack
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-08 14:17:51 +07:00
- **Updated:** 2026-12-08 15:24:37 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-budget: medium, r-golden: medium |

## Goal

Gói chất lượng review, debug và lập kế hoạch trong skill

## Relevant paths

- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/UPSTREAM_MAPPING.md`
- `scripts/audit/catalog.mjs`
- `src/core/workflow/artifact-templates.ts`
- `src/skills/catalog.ts`
- `src/skills/harnix-debug`
- `src/skills/harnix-implement`
- `src/skills/harnix-plan`
- `src/skills/harnix-review`
- `src/skills/harnix-verify`
- `test/workflow`

## Relevant specs

- `docs/HARNIX_PRD.md`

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
| `docs/UPSTREAM_MAPPING.md` | modified | +3 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +2 / -2 |
| `src/core/workflow/artifact-templates.ts` | modified | +7 / -0 |
| `src/skills/catalog.ts` | modified | +16 / -2 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-debug/references/root-cause-gate.md` | added | - |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/references/brownfield.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/references/discoveries.md` | modified | +4 / -0 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/decision-discipline.md` | modified | +12 / -0 |
| `src/skills/harnix-plan/references/grilling.md` | modified | +4 / -0 |
| `src/skills/harnix-plan/references/ready-review.md` | modified | +1 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-review/references/anti-slop.md` | added | - |
| `src/skills/harnix-review/references/disclosure.md` | modified | +8 / -0 |
| `src/skills/harnix-review/references/finding-triage.md` | modified | +12 / -0 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/evidence.md` | modified | +1 / -0 |
| `src/skills/harnix-verify/references/task-state.md` | modified | +1 / -0 |
| `test/integration/commands/skills.test.ts` | modified | +2 / -2 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/core/workflow/artifact-templates.test.ts` | modified | +6 / -0 |
| `test/unit/core/workflow/scaffold-docs.test.ts` | modified | +12 / -0 |
| `test/unit/skills/catalog.test.ts` | modified | +2 / -2 |
| `test/workflow/agentkit-reference-wording.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Reference `disclosure` của harnix-review có cổng 4 câu hỏi trước khi báo một finding (trích được dòng chính xác, mô tả được kịch bản lỗi cụ thể, đã đọc ngữ cảnh xung quanh, mức độ bảo vệ được), quy tắc finding HIGH hoặc CRITICAL phải có đoạn mã, kịch bản lỗi và lý do guard hiện có không chặn (không đủ thì hạ mức), quy tắc finding thiếu `file:line` bị loại, danh sách không báo (style, đặt tên, magic number), và nêu rõ không có finding là kết quả hợp lệ.
- [x] `ac-2` (met): Reference mới `harnix skill harnix-review --reference anti-slop` có danh mục AI slop (cấu trúc, vi mô, quy trình) kèm công thức grep cho linter bị tắt và file đặt tên chung chung, quy tắc 'không nêu được chi phí cụ thể trong codebase này thì không báo', và hai lăng kính lỗi bị nuốt cùng comment sai hoặc cũ; SKILL.md có đúng một dòng trỏ tới nó và catalog đăng ký nó.
- [x] `ac-3` (met): Các reference của harnix-review có: EXTRA và WARN khi đối chiếu spec (việc làm thừa được nêu cho người dùng, không tự gỡ), reviewer mới mỗi vòng không mang trí nhớ vòng trước với tiêu chí PASS hoặc FAIL khách quan, câu chống dễ dãi cho người kiểm chứng, và quy tắc gom mọi câu hỏi làm rõ trước khi sửa.
- [x] `ac-4` (met): Reference mới `harnix skill harnix-debug --reference root-cause-gate` có cổng 6 mục (triệu chứng, cách tái hiện, kỳ vọng so với thực tế, nguyên nhân kèm `file:line`, vì sao bây giờ, phạm vi ảnh hưởng), chứng minh hồi quy bằng cách hoàn tác bản sửa rồi xem test fail, và quy tắc timeout là chưa xác minh chứ không phải pass; SKILL.md có đúng một dòng trỏ và catalog đăng ký.
- [x] `ac-5` (met): `harnix-verify --reference evidence` có quy tắc cho con số đo (gắn nhãn measured, inferred hoặc guessed; kết luận inconclusive không bao giờ là pass), và `task-state` có dòng yêu cầu xác nhận lại mọi phê duyệt đang treo sau compaction hoặc resume, không được coi là đã duyệt.
- [x] `ac-6` (met): Các reference của harnix-plan và harnix-implement có: phân loại 5 kết quả trước khi lập plan (gồm 'không đáng làm' và dừng trước khi tạo task), Done means là trạng thái quan sát được kể cả trạng thái dọn dẹp, danh sách điều kiện dừng đóng cho khối bàn giao tự động kèm 'không làm yếu test', gom điều kiện đầu vào không tự lấy được trong một lượt, bảng chọn phương án có điều kiện bỏ cuộc và dấu hiệu xem lại, fallback khi không tương tác (mặc định cho quyết định đảo ngược được, dừng khi liên quan bảo mật), quy tắc nêu số người gọi thay vì 'cập nhật mọi nơi gọi', và 'tìm trước rồi đọc theo cửa sổ'.
- [x] `ac-7` (met): Scaffold `plan.md` của `harnix workflow --scaffold-docs` có mục `Patterns to Mirror` và `NOT Building`; tài liệu đã có nội dung riêng của người dùng vẫn không bị ghi đè khi thiếu `--force`.
- [x] `ac-8` (met): Không trần token nào được nâng và `referenceExemptions` vẫn rỗng; mọi reference mới có đúng một dòng trỏ; `docs/UPSTREAM_MAPPING.md` và PRD ghi nguồn các reference mới; `pnpm test:gates` xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 15:24:29 +07:00)
- [x] `chk-skill-wording` (focused): Test khóa nội dung và đăng ký của các reference skill mới và sửa — pass (2026-12-08 15:19:11 +07:00)
- [x] `chk-scaffold` (focused): Test mẫu plan.md và scaffold-docs — pass (2026-12-08 15:19:17 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: ngân sách token, tài liệu, nguồn skill, định tuyến — pass (2026-12-08 15:22:15 +07:00)

## Decisions

- **d-replace-not-add** — Mỗi dòng thêm vào reference phải đi kèm việc cắt chữ yếu hơn; không nâng trần token, không thêm vào `referenceExemptions`.
  - _Why:_ AGENTS.md: trần token chỉ chặn tăng, chỉ hạ khi có chỗ dư, không bao giờ nâng để qua test.
- **d-verify-source** — Trước khi chép một quy tắc từ AgentKit, đọc lại file nguồn trong ~/.claude/skills hoặc ~/.claude/agents để xác nhận chữ và ý; viết lại bằng lời của Harnix, không dán nguyên.
  - _Why:_ Báo cáo nghiên cứu do subagent viết, chưa được kiểm từng trích dẫn (xem research.md của epic).
- **d-bump** — Bump pnpm version:sync 2.43.0-dev.3 --summary <text> --kind added và cập nhật CHANGELOG khi implement; member này chạy thứ ba.
  - _Why:_ Chính sách phiên bản của epic.

## Residual risks

- **r-budget** (medium) — Reference sát trần 1200 token (ước lượng ký tự chia 4); thêm quy tắc có thể làm instruction-budget fail.
- **r-golden** (medium) — Thêm reference hoặc đổi mẫu plan.md có thể làm đổi danh sách tham chiếu trong test tích hợp và golden snapshot; chỉ cập nhật đúng chuỗi mới, không tái tạo toàn bộ golden.

## Evidence

- `chk-skill-wording` — pass (2026-12-08 15:19:11 +07:00): pnpm vitest run test/workflow/agentkit-reference-wording.test.ts test/workflow/review-verify-wording.test.ts test/workflow/reasoning-references.test.ts test/workflow/skill-reference-audit.test.ts t... — exit 0
- `chk-scaffold` — pass (2026-12-08 15:19:17 +07:00): pnpm vitest run test/unit/core/workflow/artifact-templates.test.ts test/unit/core/workflow/scaffold-docs.test.ts test/workflow/scaffold-docs-exercise.test.ts — exit 0
- `chk-gates` — pass (2026-12-08 15:22:15 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-08 15:24:29 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
