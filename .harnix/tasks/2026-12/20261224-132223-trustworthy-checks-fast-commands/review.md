# Bằng chứng tin được, suite ổn định và lệnh nhanh

- **ID:** 20261224-132223-trustworthy-checks-fast-commands
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** completed/finishing
- **Created:** 2026-12-24 13:22:23 +07:00
- **Updated:** 2026-12-24 15:00:52 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 12/12 met or waived |
| Required checks | 100% | 11/11 passed |
| Residual risks | 4 | risk-timeout-environment: medium, risk-over-refuse: medium, runner-patterns: low, suite-environment: low |

## Goal

Suite xanh ổn định, lần chạy không có test không được ghi pass, status, preflight và repo-map --query trả lời quanh một giây, và các gate hở có test chặn

## Relevant paths

- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_WORKFLOW.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `package.json`
- `pnpm-lock.yaml`
- `src/commands/epic.ts`
- `src/commands/global-uninstall.ts`
- `src/commands/resume.ts`
- `src/commands/setup.ts`
- `src/core/epics`
- `src/core/global`
- `src/core/journal`
- `src/core/platform/user-paths.ts`
- `src/core/repo-map/graph.ts`
- `src/core/verification`
- `src/core/workflow/check-output.ts`
- `src/core/workflow/epic-context.ts`
- `src/core/workflow/suite-gate.ts`
- `src/skills`
- `src/templates/harnix/workflow.ts`
- `src/utils/paths.ts`
- `src/utils/real-path.ts`
- `test`
- `vitest.config.ts`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +2 / -2 |
| `src/commands/epic.ts` | modified | +22 / -12 |
| `src/commands/global-uninstall.ts` | modified | +1 / -2 |
| `src/commands/resume.ts` | modified | +7 / -15 |
| `src/commands/setup.ts` | modified | +1 / -2 |
| `src/core/epics/epic.ts` | modified | +8 / -1 |
| `src/core/epics/members.ts` | modified | +27 / -0 |
| `src/core/global/discovery.ts` | modified | +6 / -2 |
| `src/core/global/managed-files.ts` | modified | +2 / -4 |
| `src/core/global/manifest.ts` | modified | +18 / -1 |
| `src/core/journal/learning-capture.ts` | modified | +2 / -21 |
| `src/core/journal/learning-notes.ts` | modified | +0 / -17 |
| `src/core/platform/user-paths.ts` | modified | +28 / -27 |
| `src/core/repo-map/graph.ts` | modified | +12 / -2 |
| `src/core/verification/check-report.ts` | modified | +4 / -1 |
| `src/core/verification/input-digest.ts` | modified | +12 / -31 |
| `src/core/verification/input-files.ts` | added | - |
| `src/core/workflow/check-output.ts` | modified | +44 / -13 |
| `src/core/workflow/epic-context.ts` | modified | +12 / -4 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-verify/SKILL.md` | modified | +2 / -2 |
| `src/templates/harnix/workflow.ts` | modified | +0 / -2 |
| `src/utils/paths.ts` | modified | +2 / -22 |
| `src/utils/real-path.ts` | added | - |
| `test/README.md` | modified | +7 / -0 |
| `test/integration/commands/init.test.ts` | modified | +1 / -1 |
| `test/integration/scenarios/epic-next-selection.test.ts` | modified | +20 / -1 |
| `test/unit/core/journal/learning-capture.test.ts` | modified | +17 / -33 |
| `test/unit/core/platform/user-paths.test.ts` | modified | +31 / -1 |
| `test/unit/core/repo-map/graph.test.ts` | modified | +17 / -1 |
| `test/unit/core/verification/input-files.test.ts` | added | - |
| `test/unit/core/workflow/check-output.test.ts` | modified | +50 / -0 |
| `test/unit/core/workflow/epic-context.test.ts` | modified | +34 / -1 |
| `test/unit/core/workflow/suite-gate.test.ts` | modified | +7 / -0 |
| `test/unit/utils/real-path.test.ts` | added | - |

_(2 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): pnpm run test exit 0 ba lần liên tiếp trên máy này, không test nào chạm timeout 20 giây và coverage đạt sàn hiện tại
- [x] `ac-2` (met): Số test và assertion không giảm, testTimeout toàn cục vẫn là 20 giây, và nguyên nhân đo được của timeout ghi trong test/README.md
- [x] `ac-3` (met): --run-check từ chối ghi evidence khi dotnet test --filter không khớp test nào
- [x] `ac-4` (met): --run-check từ chối output 0 test của cargo, go, mocha, gradle, phpunit và rspec
- [x] `ac-5` (met): Lần chạy có ít nhất một package xanh vẫn được ghi pass dù package khác không có test, gồm go test ./... có một dòng ok và một dòng [no test files]
- [x] `ac-6` (met): Lần đỏ có tổng kết của test runner được ghi fail dù output có chữ command not found; lệnh thật sự không tồn tại vẫn báo could not start
- [x] `ac-7` (met): status, preflight và resume --next đọc mỗi task.json tối đa một lần khi tìm epic, kết quả giữ nguyên kể cả epic có order riêng, epic hỏng và epic rỗng
- [x] `ac-8` (met): repo-map --query phân giải mỗi tên import của package một lần cho mỗi đồ thị và trả kết quả giống trước
- [x] `ac-9` (met): Danh sách skill tối đa 520 token và có test đỏ khi vượt trần; sàn skill-routing không giảm
- [x] `ac-10` (met): Suite gate có test cho nhánh tên thư mục nguồn, và init.test.ts kiểm đúng lỗi ENOENT thay cho rejects.toBeDefined
- [x] `ac-11` (met): packageManager ghim pnpm từ 11.11.0 trở lên và pnpm install --frozen-lockfile exit 0
- [x] `ac-12` (met): Task sửa lỗi không có decision, risk hay finding khi finish không sinh ghi chú nào; ghi chú cũ vẫn đọc được; bốn export không dùng đã gỡ

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-24 14:54:33 +07:00)
- [x] `chk-slow-files` (focused): 13 file từng timeout xanh 3 lần liên tiếp với cấu hình mặc định — pass (2026-12-24 14:50:37 +07:00)
- [x] `chk-check-output` (focused): Phân loại 0 test, lần xanh lẫn package không test, lần đỏ thật và lỗi khởi động — pass (2026-12-24 14:30:39 +07:00)
- [x] `chk-exercise-zero-test` (focused): Exercise: --run-check qua CLI với output đã ghi từ dotnet thật và mẫu go nhiều package — pass (2026-12-24 14:48:58 +07:00)
- [x] `chk-scans` (focused): Đếm lượt đọc task và lượt phân giải import bằng loader tiêm vào; golden giữ nguyên — pass (2026-12-24 14:30:59 +07:00)
- [x] `chk-gaps` (focused): Suite gate, init, trần danh sách skill và nguồn sinh bài học — pass (2026-12-24 14:49:06 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh, gồm sàn skill-routing và cấu trúc test — pass (2026-12-24 14:49:23 +07:00)
- [x] `chk-frozen-install` (focused): Lockfile cài được với pnpm mới — pass (2026-12-24 14:31:46 +07:00)
- [x] `check-lint` (full): Định dạng và ESLint — pass (2026-12-24 14:51:20 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu, bắt import tới export đã gỡ — pass (2026-12-24 14:50:46 +07:00)
- [x] `chk-suite-repeat` (full): Suite đầy đủ xanh hai lần liên tiếp; cùng check-suite là ba lần — pass (2026-12-24 15:00:30 +07:00)

## Decisions

- **merge-five-drafts** — Gộp timeout suite, phân loại output, vòng lặp thừa, gate hở và gỡ mã thừa vào một task Full, mỗi phần một slice
  - _Why:_ Người dùng yêu cầu ít task Full thay cho nhiều task Lite; các phần cùng cổng pnpm run test
- **suite-first** — Slice timeout làm trước, các slice sau dựa vào suite xanh
  - _Why:_ Mọi task đều phải qua pnpm run test
- **share-input-reads** — Digest của nhiều check trong một báo cáo dùng chung một lần đọc file; snapshot trước và sau --run-check luôn đọc lại đĩa
  - _Why:_ status đọc 9094 lượt cho 1331 file; dùng chung qua một lần chạy check sẽ che thay đổi do chính check gây ra

## Residual risks

- **risk-timeout-environment** (medium) — Timeout có thể do phần mềm diệt virus hoặc tải máy. Dấu hiệu: số đo I/O lệch lớn giữa các lần. Khi đó dừng slice này và hỏi người dùng về số worker; các slice khác vẫn làm được.
- **risk-over-refuse** (medium) — Mẫu 0 test quá rộng chặn nhầm lần xanh thật. Mỗi mẫu phải có một ca dương và một ca âm; cargo, gradle, phpunit, rspec chỉ có mẫu soạn theo tài liệu, chưa chạy runner thật.
- **runner-patterns** (low) — Câu báo không có test của go, cargo, mocha, gradle, phpunit và rspec chỉ kiểm bằng output mẫu; máy này không có các công cụ đó
- **suite-environment** (low) — Suite vẫn phụ thuộc tải máy: 3 worker nhanh ngang 6 worker vì nghẽn ổ đĩa; maxWorkers giữ 6 theo lựa chọn hiện có

## Evidence

- `chk-slow-files` — pass (2026-12-24 14:50:37 +07:00): harnix tool run-summary --repeat 3 --timeout 600 -- pnpm exec vitest run test/integration/commands/global-doctor.test.ts test/integration/scenarios/cli-lifecycle.test.ts test/integration/scenarios/... — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-check-output` — pass (2026-12-24 14:30:39 +07:00): pnpm exec vitest run test/unit/core/workflow/check-output.test.ts test/unit/core/workflow/run-check.test.ts — exit 0
- `chk-exercise-zero-test` — pass (2026-12-24 14:48:58 +07:00): pnpm exec vitest run test/workflow/run-check-exercise.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-scans` — pass (2026-12-24 14:30:59 +07:00): pnpm exec vitest run test/unit/core/workflow/epic-context.test.ts test/unit/core/epics test/unit/commands/status.test.ts test/integration/commands/epic.test.ts test/integration/scenarios/epic-next-... — exit 0
- `chk-gaps` — pass (2026-12-24 14:49:06 +07:00): pnpm exec vitest run test/unit/core/workflow/suite-gate.test.ts test/integration/commands/init.test.ts test/workflow/measure-tokens.test.ts test/unit/core/journal — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-24 14:49:23 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-frozen-install` — pass (2026-12-24 14:31:46 +07:00): pnpm install --frozen-lockfile — exit 0
- `check-suite` — pass (2026-12-24 14:54:33 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-24 14:51:20 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-24 14:50:46 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-suite-repeat` — pass (2026-12-24 15:00:30 +07:00): harnix tool run-summary --repeat 2 --timeout 850 -- pnpm run test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
