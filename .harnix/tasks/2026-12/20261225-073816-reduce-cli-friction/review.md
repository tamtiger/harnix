# Bớt ma sát CLI: check trùng, facts, epic và lệnh test Python

- **ID:** 20261225-073816-reduce-cli-friction
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-25 07:38:16 +07:00
- **Updated:** 2026-12-25 12:29:27 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 9/9 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 3 | r-suite-gate: medium, r-kiro-stored-data: low, r-replace-check-authority: low |

## Goal

bỏ check mặc định khi đã khai báo check tương đương; facts stale theo nội dung; `epic`, `update`, `verify-plan --path`, pipe đóng sớm; nhận diện `unittest`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +5 / -11 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +3 / -3 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +4 / -0 |
| `docs/prompts/v3-real-run-scenarios.md` | modified | +3 / -3 |
| `docs/prompts/weekly-session-audit-plan.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +4 / -3 |
| `src/cli.ts` | modified | +6 / -1 |
| `src/commands/update.ts` | modified | +12 / -0 |
| `src/core/platform/facts.ts` | modified | +6 / -0 |
| `src/core/spec/project-facts.ts` | modified | +17 / -0 |
| `src/core/stack/python-tests.ts` | added | - |
| `src/core/stack/verify-detection.ts` | modified | +2 / -1 |
| `src/core/stack/verify-plan.ts` | modified | +19 / -5 |
| `src/core/tools/precommit.ts` | modified | +6 / -1 |
| `src/core/tools/run-summary.ts` | modified | +1 / -1 |
| `src/core/tools/text-files.ts` | modified | +7 / -2 |
| `src/core/workflow/facts-hint.ts` | modified | +0 / -17 |
| `src/core/workflow/init-suite-check.ts` | added | - |
| `src/core/workflow/init-task.ts` | modified | +5 / -3 |
| `src/core/workflow/preflight.ts` | modified | +3 / -2 |
| `src/core/workflow/technique-triggers.ts` | modified | +5 / -5 |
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
| `src/templates/harnix/activation.ts` | modified | +1 / -1 |
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `src/utils/broken-pipe.ts` | added | - |
| `src/utils/project-discovery.ts` | modified | +7 / -0 |
| `test/integration/commands/epic.test.ts` | modified | +28 / -0 |
| `test/integration/scenarios/cli-workflow.test.ts` | modified | +1 / -0 |
| `test/support/tool-run.ts` | modified | +1 / -1 |
| `test/unit/core/stack/python-tests.test.ts` | added | - |
| `test/unit/core/stack/verify-plan.test.ts` | modified | +13 / -0 |
| `test/unit/core/tools/precommit.test.ts` | modified | +11 / -1 |
| `test/unit/core/tools/run-summary.test.ts` | modified | +2 / -1 |

_(7 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): `workflow --init` không thêm `check-suite` khi một check đã khai báo có lệnh tương đương, cùng `cwd`, phủ mọi tiêu chí và `inputs` thỏa suite gate; thiếu một điều kiện thì vẫn thêm
- [x] `ac-2` (met): `projectFactsStale` là true chỉ khi nội dung facts dựng lại khác file hiện có; commit không đổi stack hay lệnh thì là false
- [x] `ac-3` (met): `harnix epic` cho cùng kết quả từ gốc và từ thư mục con; `epic` và `update` ngoài project báo cần khởi tạo, không in ENOENT
- [x] `ac-4` (met): Dự án Python có test import `unittest` và không có dấu hiệu pytest nhận lệnh `python -m unittest`; các dự án khác giữ `pytest`
- [x] `ac-5` (met): `verify-plan --path` không khớp package nào thì có cảnh báo trong `warnings`
- [x] `ac-6` (met): Bên đọc đóng pipe sớm thì `harnix` thoát không in stack trace
- [x] `ac-7` (met): Phiên bản là 3.1.0, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh
- [x] `ac-9` (met): Luật Route cho phép làm trực tiếp, không cần task và không cần người dùng nhắc, một thay đổi nhỏ và rõ ràng: một hành vi, tối đa ba file kể cả test, không đổi dữ liệu lưu, schema, hợp đồng công khai hay bảo mật; vẫn viết test trước, chạy test và nói rõ không tạo task; mọi bản sinh ra cho các nền tảng, AGENTS.md và tài liệu cùng nghĩa, trong ngân sách token
- [x] `ac-10` (met): Khối luật luôn được nạp nêu rõ: đổi dữ liệu đang lưu, schema, API công khai hoặc bảo mật luôn là task Full, dừng ở ready chờ người dùng duyệt trước khi sửa mã; câu chữ này cùng nghĩa ở mọi nền tảng và trong ngân sách token

## Required checks

- [x] `check-suite` (full): Chạy toàn bộ suite — pass (2026-12-25 12:09:30 +07:00)
- [x] `chk-init` (focused): Check mặc định và facts — pass (2026-12-25 12:07:31 +07:00)
- [x] `chk-cli` (focused): Lệnh epic, update và pipe đóng — pass (2026-12-25 12:06:42 +07:00)
- [x] `chk-detect` (focused): Nhận diện lệnh test — pass (2026-12-25 12:06:37 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh — pass (2026-12-25 12:29:16 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-25 12:10:04 +07:00)
- [x] `chk-types` (full): Kiểm kiểu — pass (2026-12-25 12:10:13 +07:00)

## Decisions

- **trace-door** — Hoàn tác bằng một lần revert, không có dữ liệu phải chuyển đổi.
  - _Why:_ Không đổi schema TaskRecord, config hay manifest.
- **facts-by-content** — Facts được so theo nội dung dựng lại, không theo commit.
  - _Why:_ Cờ luôn bật thì không còn là tín hiệu; ba agent ghi nhận nó trong lần chạy thật đều bỏ qua.
- **small-change-bypass** — Thay đổi nhỏ và rõ ràng không cần task, kể cả khi người dùng không nói.
  - _Why:_ Người dùng quyết định ngày 2026-12-25: tạo task cho việc nhỏ tốn token và thời gian. Ngưỡng ba file là đề xuất, chờ người dùng duyệt plan.

## Residual risks

- **r-suite-gate** (medium) — Bỏ check mặc định làm yếu suite gate. Dấu hiệu: một task tới được finish mà không có check nào chạy cả suite. Giảm thiểu: chỉ bỏ khi check đã khai báo thỏa chính hàm của gate. Dừng: nếu phải nới gate để test xanh thì quay lại planning.
- **r-kiro-stored-data** (low) — Kiro v3 đổi file dữ liệu lưu mà không tạo task Full (0/1 ở A2); 4/5 phiên khác dừng đúng ở ready.
- **r-replace-check-authority** (low) — Hai trong năm phiên A4 dùng --replace-check khi người dùng chưa cho phép; Harnix không phân biệt được ai quyết định.

## Evidence

- `chk-init` — pass (2026-12-25 12:07:31 +07:00): pnpm exec vitest run test/unit/core/workflow — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-cli` — pass (2026-12-25 12:06:42 +07:00): pnpm exec vitest run test/integration/commands/epic.test.ts test/integration/commands/update.test.ts test/unit/utils/project-discovery.test.ts test/unit/utils/broken-pipe.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-detect` — pass (2026-12-25 12:06:37 +07:00): pnpm exec vitest run test/unit/core/stack — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-25 12:29:16 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-25 12:09:30 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-25 12:10:04 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-25 12:10:13 +07:00): pnpm typecheck — exit 0
