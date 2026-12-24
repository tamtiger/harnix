# Tài liệu một nguồn và luật gom task rõ ràng

- **ID:** 20261224-132224-single-source-docs-task-grouping
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** completed/finishing
- **Created:** 2026-12-24 13:22:24 +07:00
- **Updated:** 2026-12-24 16:27:40 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 8/8 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 3 | risk-lost-rule: medium, risk-agy-script-not-rerun: low, risk-runner-samples: low |

## Goal

Mỗi hợp đồng còn một bản đúng với mã, AGENTS.md chỉ giữ luật hiện hành, và agent gom việc thành ít task Full thay vì nhiều epic và task Lite

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs`
- `package.json`
- `scripts`
- `src/commands/workflow-lifecycle-handlers.ts`
- `src/core/config`
- `src/core/epics`
- `src/core/tasks`
- `src/core/workflow`
- `src/skills`
- `src/utils`
- `test/integration/commands/workflow-lifecycle-handlers.test.ts`
- `test/unit/core`
- `test/workflow`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +31 / -22 |
| `CHANGELOG.md` | modified | +5 / -11 |
| `README.md` | modified | +1 / -1 |
| `docs/GLOBAL_SETUP_REFACTOR_PLAN.md` | modified | +1 / -1 |
| `docs/HARNESS_RESEARCH.md` | modified | +11 / -1 |
| `docs/HARNIX_PRD.md` | modified | +5 / -5 |
| `docs/HARNIX_WORKFLOW.md` | modified | +2 / -2 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +20 / -442 |
| `docs/MAINTAINER_REFERENCE.md` | added | +68 / -0 |
| `docs/RULE_OWNERSHIP.md` | modified | +1 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-advisories.mjs` | modified | +45 / -3 |
| `scripts/exercise-antigravity-hook.mjs` | modified | +22 / -13 |
| `scripts/smoke-node-floor.mjs` | modified | +10 / -0 |
| `src/commands/workflow-lifecycle-handlers.ts` | modified | +2 / -4 |
| `src/core/config/config.ts` | modified | +5 / -1 |
| `src/core/epics/migrate.ts` | modified | +5 / -1 |
| `src/core/tasks/task-state.ts` | modified | +8 / -6 |
| `src/core/tasks/workflow-helpers.ts` | modified | +1 / -3 |
| `src/core/workflow/check-output.ts` | modified | +10 / -7 |
| `src/core/workflow/epic-init-advisory.ts` | modified | +29 / -2 |
| `src/core/workflow/epic-size-advisory.ts` | modified | +1 / -1 |
| `src/core/workflow/index.ts` | modified | +0 / -1 |
| `src/core/workflow/init-epic.ts` | modified | +10 / -4 |
| `src/core/workflow/schema.ts` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-plan/references/epic.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/utils/clock.ts` | modified | +5 / -0 |
| `src/utils/filesystem.ts` | modified | +12 / -6 |
| `test/integration/commands/workflow-lifecycle-handlers.test.ts` | modified | +9 / -2 |
| `test/unit/core/config/config.test.ts` | modified | +10 / -0 |
| `test/unit/core/epics/migrate.test.ts` | modified | +14 / -0 |
| `test/unit/core/tasks/task-state.test.ts` | modified | +10 / -0 |
| `test/unit/core/workflow/check-output.test.ts` | modified | +16 / -0 |
| `test/unit/core/workflow/epic-init-advisory.test.ts` | modified | +37 / -1 |
| `test/unit/core/workflow/index.test.ts` | modified | +0 / -1 |
| `test/unit/core/workflow/init-epic.test.ts` | modified | +21 / -1 |

_(5 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Mỗi mục từ 1 đến 4.25 xuất hiện đúng một lần trong docs/IMPLEMENTATION_PLAN.md, và test đỏ khi một tiêu đề bị lặp
- [x] `ac-2` (met): Mọi câu hợp đồng chỉ có ở một trong hai bản được giữ, hoặc nằm trong bảng đối chiếu kèm chỗ trong mã chứng minh nó đã cũ; field, enum và transition không đổi
- [x] `ac-3` (met): PRD nêu đúng số lệnh public mà CLI có và đúng đường dẫn guide, có test so số đó với CLI; HARNESS_RESEARCH.md không còn hai mục 3.11 và có OpenCode, Cursor
- [x] `ac-4` (met): AGENTS.md không còn dòng kể lịch sử phiên bản kiểu từ 2.x, From 2.x, Since 2.x, nhỏ hơn 46.800 byte, và có test chặn mốc phiên bản quay lại
- [x] `ac-5` (met): Mọi luật hiện hành trong AGENTS.md cũ còn trong bản mới hoặc ở tài liệu được trỏ tới, theo bảng đối chiếu; test ghim câu chữ được chuyển theo, không bị xóa
- [x] `ac-6` (met): Hướng dẫn epic nêu rõ: một yêu cầu tối đa một epic, việc nhỏ là slice trong một task Full, member Lite chỉ khi tách được bằng rủi ro hoặc thứ tự, mở epic thứ hai phải có người dùng đồng ý
- [x] `ac-7` (met): --init-epic, kể cả --dry-run, trả lời khuyên gộp trong trường advisories của JSON ở stdout, không chỉ ở stderr
- [x] `ac-8` (met): --init-epic nêu lời khuyên khi đã có epic khác mà mọi member còn planning, và không nêu khi epic kia đã bắt đầu hoặc đã xong

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-24 16:19:47 +07:00)
- [x] `chk-docs` (focused): Toàn vẹn hợp đồng, dữ kiện PRD, AGENTS.md và hợp đồng CLI — pass (2026-12-24 16:13:01 +07:00)
- [x] `chk-epic-advice` (focused): Lời khuyên gộp member và cảnh báo epic thứ hai — pass (2026-12-24 16:13:07 +07:00)
- [x] `chk-exercise-init-epic` (focused): Exercise: --init-epic qua CLI, chỉ đọc stdout vẫn thấy lời khuyên — pass (2026-12-24 16:13:17 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh, gồm trần token và nguồn skill — pass (2026-12-24 16:13:34 +07:00)
- [x] `check-lint` (full): Định dạng và ESLint — pass (2026-12-24 16:15:45 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu — pass (2026-12-24 16:15:08 +07:00)

## Decisions

- **move-version-history** — Chuyển lịch sử phiên bản ra khỏi AGENTS.md, chỉ giữ luật hiện hành
  - _Why:_ Người dùng chốt 2026-12-24; file 77.892 byte được nạp ở mọi session của repo này
- **one-epic-few-full** — Một yêu cầu tối đa một epic, ưu tiên ít task Full nhiều slice; hạn chế nhiều task Lite
  - _Why:_ Người dùng yêu cầu 2026-12-24 sau khi agent tạo 3 epic và 12 task cho một yêu cầu; skill chỉ giới hạn member trong từng epic và cảnh báo chỉ in ở stderr
- **keep-skill-version-stamp** — Giữ dấu version trong từng SKILL.md, xem lại khi task này xong
  - _Why:_ Bộ nạp skill đang bắt buộc trường này
- **dec-reference-split** — AGENTS.md chỉ giữ luật hiện hành, nguyên văn dài nằm trong docs/MAINTAINER_REFERENCE.md và mỗi mục có một dòng trỏ tới.
  - _Why:_ Agent nạp AGENTS.md mọi phiên nên phần chi tiết chỉ nên đọc khi sửa đúng vùng đó; test giữ hai bên khớp nhau.
- **dec-epic-advice-not-block** — Mở epic thứ hai khi epic trước chưa bắt đầu chỉ sinh advisory, không từ chối lệnh.
  - _Why:_ CLI không biết hai epic có cùng một yêu cầu hay không, nên chặn cứng sẽ chặn cả trường hợp hợp lệ.
- **dec-non-utf8-config** — Config không phải UTF-8 phải bị từ chối khi đọc, không chỉ khi ghi.
  - _Why:_ Mọi lần ghi config đều viết lại cả file, nên giá trị đã mất byte lúc đọc sẽ hỏng vĩnh viễn trên đĩa.

## Residual risks

- **risk-lost-rule** (medium) — Gộp hoặc cắt tài liệu làm mất một luật đang có hiệu lực. Dấu hiệu: bảng đối chiếu có dòng không có nơi chứa mới. Dừng khi hai bản mâu thuẫn mà mã không phân xử được, và hỏi người dùng.
- **risk-agy-script-not-rerun** (low) — Script exercise-antigravity-hook.mjs được siết điều kiện đạt sau lần chạy agy thật; điều kiện mới chỉ được kiểm bằng unit test. (Mitigation: Chạy lại node scripts/exercise-antigravity-hook.mjs bằng profile tạm khi có đăng nhập.)
- **risk-runner-samples** (low) — Mẫu nhận diện lần chạy không có test của cargo, gradle, go, mocha, phpunit, rspec và maven chỉ được kiểm trên output mẫu. (Mitigation: Bổ sung mẫu từ output thật khi gặp báo nhầm.)

## Evidence

- `chk-docs` — pass (2026-12-24 16:13:01 +07:00): pnpm exec vitest run test/workflow/implementation-plan-integrity.test.ts test/workflow/docs-task-contract.test.ts test/workflow/rule-ownership.test.ts test/workflow/cli-contract.test.ts test/unit/docs — exit 0
- `chk-epic-advice` — pass (2026-12-24 16:13:07 +07:00): pnpm exec vitest run test/unit/core/workflow/epic-init-advisory.test.ts test/unit/core/workflow/epic-merge-advisory.test.ts test/unit/core/workflow/init-epic.test.ts — exit 0
- `chk-exercise-init-epic` — pass (2026-12-24 16:13:17 +07:00): pnpm exec vitest run test/workflow/advisories-exercise.test.ts — exit 0
- `chk-gates` — pass (2026-12-24 16:13:34 +07:00): pnpm test:gates — exit 0
- `check-typecheck` — pass (2026-12-24 16:15:08 +07:00): pnpm typecheck — exit 0
- `check-lint` — pass (2026-12-24 16:15:45 +07:00): pnpm lint — exit 0
- `check-suite` — pass (2026-12-24 16:19:47 +07:00): pnpm test — exit 0
