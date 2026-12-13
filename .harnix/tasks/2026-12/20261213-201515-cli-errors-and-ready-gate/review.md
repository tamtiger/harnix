# Thông điệp lỗi CLI tự chỉ cách sửa và cổng await rõ ràng

- **ID:** 20261213-201515-cli-errors-and-ready-gate
- **Mode:** full
- **Epic:** 20261213-201514-agent-experience-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-13 20:15:15 +07:00
- **Updated:** 2026-12-13 22:25:22 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-golden: medium, r-hint-order: low |

## Goal

Lỗi của harnix workflow mà agent hay gặp (--task, digest, cờ thiếu, scaffold-docs) tự nêu lệnh đúng để sửa trong một lần; đầu ra await nói rõ phải dừng chờ duyệt.

## Relevant paths

- `docs/HARNIX_WORKFLOW.md`
- `src/commands/workflow-error-hints.ts`
- `src/commands/workflow-flag-owners.ts`
- `src/commands/workflow-flags.ts`
- `src/core/verification/input-digest.ts`
- `src/core/workflow/plan-edit.ts`
- `src/core/workflow/preflight.ts`
- `src/core/workflow/scaffold-docs.ts`
- `test/integration/commands/workflow-flags.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/commands/workflow-flag-owners.ts` | modified | +4 / -0 |
| `src/commands/workflow-flags.ts` | modified | +7 / -4 |
| `src/core/verification/input-digest.ts` | modified | +4 / -1 |
| `src/core/workflow/plan-check-notice.ts` | added | - |
| `src/core/workflow/preflight.ts` | modified | +7 / -0 |
| `src/core/workflow/remove-check.ts` | modified | +4 / -1 |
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
| `test/integration/commands/workflow-flag-owners.test.ts` | added | - |
| `test/integration/commands/workflow-handlers.test.ts` | modified | +5 / -1 |
| `test/unit/core/workflow/evidence-flags.test.ts` | modified | +13 / -0 |
| `test/unit/core/workflow/plan-check-notice.test.ts` | added | - |
| `test/workflow/behavior-snapshot.golden.json` | modified | +3 / -2 |
| `test/workflow/preflight-await-hint.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Chạy một action không nhận --task (ví dụ 'harnix workflow --task <id> --run-check <check>') trả lỗi exit khác 0 có dòng Gợi ý nêu danh sách action nhận --task, sinh từ cùng bảng EDIT_ACTIONS mà FLAG_OWNERS dùng.
- [x] `ac-2` (met): Khi '--evidence' hoặc '--run-checks' bị từ chối với 'Verification input digest does not match', lỗi có dòng Gợi ý nêu 'harnix workflow --run-check <check-id>' (tự chụp digest và ghi evidence) và 'harnix workflow --snapshot --check <check-id>'; không còn thông điệp digest nào thiếu dòng Gợi ý.
- [x] `ac-3` (met): Chạy '--add-decision <id>' thiếu cả --text và --rationale, hoặc '--add-criterion <id>' thiếu cả --text và --check, trả đúng một lỗi liệt kê mọi cờ còn thiếu kèm một ví dụ lệnh đầy đủ; không báo từng cờ một qua nhiều lần chạy.
- [x] `ac-4` (met): Chạy '--remove-check <id>' khi plan.md (hoặc prd.md) của task Full còn nhắc [<id>] in một dòng 'notice:' trên stderr nêu file và số dòng còn nhắc id đó cùng việc cần làm (xóa hoặc sửa dòng checklist, hoặc chạy '--scaffold-docs --force'); exit code 0 và không ghi vào plan.md; khi không còn dòng nào nhắc id thì không in notice.
- [x] `ac-5` (met): 'harnix workflow --preflight' ở status ready/ready (nextStage await) trả thêm trường awaitHint: một câu tiếng Việt nêu phải dừng chờ người dùng duyệt kế hoạch và lệnh được phép tiếp theo ('harnix workflow --transition in_progress/implementing' chỉ sau khi yêu cầu mới nhất cho phép triển khai); các nextStage khác không có trường này.
- [x] `ac-6` (met): Chạy '--transition <status>/<checkpoint> --task <id>' không kèm --dry-run trả lỗi exit khác 0 giữ nguyên câu cũ và thêm dòng Gợi ý nêu hai lệnh đúng: thêm --dry-run, hoặc bỏ --task và dùng 'harnix resume <id> --force' để chuyển task.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-13 22:24:10 +07:00)
- [x] `chk-errors` (focused): Test tập trung thông điệp lỗi CLI, scaffold-docs và preflight — pass (2026-12-13 22:20:45 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh (CLI, tài liệu, golden, ngân sách token) — pass (2026-12-13 22:21:01 +07:00)
- [x] `check-static` (full): Lint (prettier và eslint) trên mã và test — pass (2026-12-13 22:25:00 +07:00)

## Decisions

- **d-reviewed** — Không thêm dấu xác nhận ready-review do CLI giữ (stamp trong .harnix/tmp) ở member này.
  - _Why:_ --reviewed là cờ tự khai, nhưng chặn bằng stamp phải đổi hàng chục test và golden gọi trực tiếp --reviewed và không chứng minh được agent đã đọc checklist; để lại làm quyết định riêng nếu số liệu audit sau member này vẫn cho thấy --reviewed bị truyền ngay trong lượt dry-run.
- **d-set-paths** — Giữ nguyên thông điệp --set-paths.
  - _Why:_ Mã đã có SET_PATHS_HINT nêu đúng dạng '--set-paths --relevant-path <path> ...'; transcript cho thấy một session sửa ngay nhờ hint này, nên chỉ theo dõi bằng audit, không đổi.
- **trace-door** — Cửa hai chiều: một git revert khôi phục toàn bộ; vẫn là Full vì chạm bề mặt CLI và đầu ra preflight.
  - _Why:_ Thêm dòng hint và một trường preflight, không đổi schema, mã thoát hay dữ liệu đã lưu.

## Residual risks

- **r-golden** (medium) — Tripwire: test:gates hoặc behavior-snapshot.golden.json đổi ngoài các chuỗi mới. Mitigation: chỉ chạy HARNIX_UPDATE_GOLDEN=1 cho đúng chuỗi mới (preflight awaitHint, Gợi ý digest/--task). Stop condition: golden đổi ở trường không liên quan thì dừng và replan.
- **r-hint-order** (low) — Tripwire: một test cũ khẳng định thông điệp lỗi nguyên văn không có dòng Gợi ý. Mitigation: thêm Gợi ý ở cuối thông điệp, không đổi phần đầu để các test và audit errorKinds (regex trong scripts/audit/metrics/cli.mjs) vẫn khớp. Stop condition: audit phân loại lại một lỗi sang cli-other thì sửa regex ERROR_KINDS cùng task.

## Evidence

- `chk-errors` — pass (2026-12-13 22:20:45 +07:00): pnpm vitest run test/integration/commands/workflow-flags.test.ts test/integration/commands/workflow-handlers.test.ts test/unit/core/workflow/scaffold-docs.test.ts test/unit/core/workflow/preflight.... — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-13 22:21:01 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-13 22:24:10 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-static` — pass (2026-12-13 22:25:00 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
