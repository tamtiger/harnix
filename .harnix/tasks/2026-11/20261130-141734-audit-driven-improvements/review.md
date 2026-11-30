# Cải tiến Harnix từ số liệu audit agent

- **ID:** 20261130-141734-audit-driven-improvements
- **Mode:** full
- **Follow-up of:** 20261130-141723-agent-usage-audit
- **Status:** completed/finishing
- **Created:** 2026-11-30 14:17:34 +07:00
- **Updated:** 2026-11-30 15:10:50 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-plus-in-list: low, r-help-golden: low |

## Goal

Biến số liệu của lần chạy audit đầu thành các cải tiến nhỏ, có kiểm chứng: hint cho tổ hợp cờ hay sai, nhắc hướng dẫn agent lỗi thời, và điều chỉnh hướng dẫn điều hướng mã.

## Relevant paths

- `.harnix/workflow.md`
- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/AGENT_USAGE_AUDIT.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `package.json`
- `scripts/exercise-id-list-separators.mjs`
- `src/commands/workflow-command.ts`
- `src/commands/workflow-handler-utils.ts`
- `src/core/workflow/schema.ts`
- `src/templates/harnix/workflow.md`
- `test/integration/commands/workflow-flags.test.ts`
- `test/unit/commands/workflow-handler-utils.test.ts`
- `test/workflow/cli-contract.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +14 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-id-list-separators.mjs` | added | - |
| `src/commands/workflow-command.ts` | modified | +12 / -4 |
| `src/commands/workflow-handler-utils.ts` | modified | +2 / -1 |
| `src/core/workflow/schema.ts` | modified | +3 / -0 |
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
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/integration/commands/workflow-handler-utils.test.ts` | added | - |
| `test/unit/commands/workflow-handler-utils.test.ts` | modified | +6 / -0 |
| `test/unit/core/workflow/schema.test.ts` | modified | +4 / -0 |
| `test/workflow/behavior-snapshot.golden.json` | modified | +1 / -0 |
| `test/workflow/cli-contract.test.ts` | modified | +15 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): docs/AGENT_USAGE_AUDIT.md có mục 'Cải tiến chốt từ lần chạy đầu' nêu từng cải tiến được chọn và từng đề xuất bị bác, mỗi mục kèm số liệu nguồn (số đếm, không đường dẫn) và loại cần duyệt; đề xuất doctor 'hướng dẫn lỗi thời' bị bác vì không có lệnh lỗi thời nào trong 21 session Kiro từ 2026-10-01 và doctor đã có global-managed-outdated, obsolete, deleted.
- [x] `ac-2` (met): Các cờ nhận danh sách id (--criteria, --criterion, --evidence-ids, --check, --epic-order) chấp nhận dấu + làm dấu phân tách bên cạnh dấu phẩy và khoảng trắng, như đặc tả của --with-check: 'harnix workflow --set-check <id> --criteria ac-1+ac-2' ra cùng kết quả với 'ac-1,ac-2' thay vì lỗi 'contains invalid criterion ID format'; có test hồi quy cho splitList và một test tích hợp qua handler.
- [x] `ac-3` (met): Mô tả cờ --criteria trong 'harnix workflow --help', template workflow.md, docs/HARNIX_WORKFLOW.md và --schema nêu các dấu phân tách được chấp nhận (phẩy, cộng, khoảng trắng) và khớp nhau; test cli-contract xanh.
- [x] `ac-4` (met): AGENTS.md, README.md, docs/HARNIX_PRD.md và CHANGELOG đồng bộ; phiên bản gói 2.41.2; trần token không được nâng.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-11-30 15:10:41 +07:00)
- [x] `chk-improve-focused` (focused): dấu + trong danh sách id và hợp đồng CLI — pass (2026-11-30 15:07:11 +07:00)
- [x] `chk-improve-gates` (focused): cổng hợp đồng và tài liệu — pass (2026-11-30 15:07:24 +07:00)
- [x] `chk-exercise-id-list` (focused): exercise: chạy CLI đã build trong dự án tạm, --criteria ac-1+ac-2 thành công và cho cùng kết quả với dấu phẩy — pass (2026-11-30 15:07:27 +07:00)

## Decisions

- **d-reject-stale-doctor** — Không thêm finding doctor về hướng dẫn lỗi thời: 0 lệnh lỗi thời trong 21 session Kiro từ 2026-10-01 (số 16 đến từ session cũ) và doctor đã có global-managed-outdated, obsolete, deleted.
  - _Why:_ Số liệu tách theo ngày bác giả thuyết ban đầu; thêm finding là chi phí không có bằng chứng.
- **d-plus-separator** — Chấp nhận dấu + trong danh sách id thay vì in hint: --with-check đã dùng + nên hai quy ước cùng tồn tại, và id không bao giờ chứa +.
  - _Why:_ Sửa nguyên nhân rẻ hơn giải thích lỗi; chỉ nới đầu vào nên không phá hợp đồng.
- **d-kiro-repomap-deferred** — Hoãn việc tăng dùng repo-map cho Kiro: hướng dẫn đã nằm trong khối luôn nạp, trần token không được nâng, hook PreToolUse của Kiro chưa kiểm chứng, và Kiro không có session nào từ 2026-11-20.
  - _Why:_ Không có đòn bẩy trong phạm vi; cần research riêng và số liệu mới.
- **trace-door** — Cửa hai chiều: sửa một hàm tách chuỗi, vài mô tả và tài liệu; một lần revert khôi phục toàn bộ. Task Full vì đụng hợp đồng CLI và template workflow.md.
  - _Why:_ Pass 1 của pre-ready-risk.
- **d-prettier-md-slip** — Chạy 'prettier --write src test' trực tiếp đã định dạng lại bảng trong workflow.md và 23 reference md; đã revert bằng git checkout các file đó rồi dùng pnpm format (chỉ ts/js) từ đó.
  - _Why:_ Prettier trong repo này chỉ áp dụng cho ts/js; md trong src/ là nội dung bị đo trần token nên không được định dạng lại.

## Residual risks

- **r-plus-in-list** (low) — Một nơi dùng splitList cho giá trị có thể chứa dấu +, bị cắt sai. Tripwire: test tích hợp hoặc test hiện có của --input/--check đỏ. Stop: nếu có nơi như vậy thì tách hàm riêng cho id và giữ splitList cũ. (Mitigation: đã kiểm các nơi dùng; splitGlobList tách riêng cho glob)
- **r-help-golden** (low) — Đổi chuỗi mô tả cờ làm behavior-snapshot.golden.json hoặc test help đổi. Tripwire: test:gates đỏ ở golden. Stop: chỉ chạy HARNIX_UPDATE_GOLDEN=1 cho đúng dòng mô tả và đọc diff, không để làm refactor khác qua. (Mitigation: đọc diff golden trước khi giữ)

## Evidence

- `chk-improve-focused` — pass (2026-11-30 15:07:11 +07:00): pnpm vitest run test/unit/commands/workflow-handler-utils.test.ts test/integration/commands/workflow-flags.test.ts test/workflow/cli-contract.test.ts — exit 0
- `chk-improve-gates` — pass (2026-11-30 15:07:24 +07:00): pnpm test:gates — exit 0
- `chk-exercise-id-list` — pass (2026-11-30 15:07:27 +07:00): node scripts/exercise-id-list-separators.mjs — exit 0
- `check-suite` — pass (2026-11-30 15:10:41 +07:00): pnpm test — exit 0
