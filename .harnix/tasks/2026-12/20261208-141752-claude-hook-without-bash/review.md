# Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance

- **ID:** 20261208-141752-claude-hook-without-bash
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-08 14:17:52 +07:00
- **Updated:** 2026-12-08 16:56:53 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 7 | r-global-write: high, r-powershell-latency: medium, r-installed-skew: medium, r-frozen-contract: high, r-score-gaming: low, risk-contradiction-heuristic: low, risk-shell-min-version: low |

## Goal

Hook Claude chạy bằng PowerShell trên Windows; doctor --score xác định và manifest có provenance build

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `src/configurators/claude.ts`
- `src/core/doctor`
- `src/core/global`
- `src/core/managed`
- `test/migration`
- `test/platform/claude-global.test.ts`
- `test/unit/core/doctor`
- `test/unit/core/global`

## Relevant specs

- `docs/HARNIX_PRD.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +6 / -17 |
| `README.md` | modified | +9 / -9 |
| `docs/HARNIX_PRD.md` | modified | +2 / -2 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +2 / -0 |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +3 / -1 |
| `src/commands/doctor.ts` | modified | +1 / -1 |
| `src/commands/global-doctor.ts` | modified | +1 / -1 |
| `src/commands/global-update.ts` | modified | +3 / -1 |
| `src/commands/setup.ts` | modified | +5 / -3 |
| `src/configurators/claude.ts` | modified | +27 / -22 |
| `src/core/doctor/claude-hook-shell-finding.ts` | added | - |
| `src/core/doctor/doctor.ts` | modified | +21 / -2 |
| `src/core/doctor/finding-codes-global.ts` | modified | +1 / -0 |
| `src/core/doctor/global-inspect.ts` | modified | +21 / -68 |
| `src/core/doctor/global-shadowing.ts` | added | - |
| `src/core/doctor/global-types.ts` | modified | +2 / -0 |
| `src/core/doctor/project.ts` | modified | +6 / -3 |
| `src/core/doctor/score-checks.ts` | added | - |
| `src/core/doctor/score.ts` | added | - |
| `src/core/journal/learning-capture.ts` | modified | +8 / -5 |
| `src/core/journal/learning-similarity.ts` | modified | +3 / -2 |
| `src/core/managed/project-files.ts` | modified | +25 / -2 |
| `src/core/versions/build-info.ts` | added | - |
| `src/core/versions/skew.ts` | modified | +25 / -6 |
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
| `test/migration/manifest-build-fields.test.ts` | added | - |
| `test/platform/claude-hook-shell.test.ts` | added | - |
| `test/platform/setup-lifecycle.test.ts` | modified | +2 / -3 |
| `test/unit/core/doctor/claude-hook-shell-finding.test.ts` | added | - |
| `test/unit/core/doctor/doctor.test.ts` | modified | +17 / -0 |
| `test/unit/core/doctor/global-shadowing.test.ts` | added | - |
| `test/unit/core/doctor/score.test.ts` | added | - |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +30 / -0 |
| `test/unit/core/versions/build-info.test.ts` | added | - |

_(3 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Trên win32, nhóm hook UserPromptSubmit `harnix-context` và nhóm PreToolUse `harnix-repo-map-hint` do configurator Claude sinh ra có `shell: "powershell"`; trên hệ điều hành khác đầu ra giữ nguyên từng byte so với hiện tại.
- [x] `ac-2` (met): Việc nhận diện quyền sở hữu nhóm hook nhận cả dạng cũ (không có `shell`) và dạng mới, nên `update --global` nâng bản đã cài tại chỗ mà không để lại hai nhóm và `uninstall --global` gỡ được cả hai dạng; nội dung người dùng tự thêm trong `settings.json` được giữ nguyên.
- [x] `ac-3` (met): `harnix doctor --global` không báo lỗi cho cả hai dạng; trên win32 với hook dạng cũ nó đưa ra finding mức info `claude-hook-shell-form` sửa được bằng `doctor --fix --global`; mã mới có trong `DOCTOR_FINDING_CODES` kèm fixture.
- [x] `ac-4` (met): Tài liệu nền tảng (PRD, AGENTS.md, README) mô tả dạng hook mới và nêu rõ điều chưa xác minh được từ nguồn chính (mốc phiên bản Claude Code tối thiểu của trường `shell`); không test nào chạm `~/.claude` thật.
- [x] `ac-5` (met): `harnix doctor --score` thêm trường `score` ({ overall, max, categories[], topActions[] tối đa 3 }) tính xác định từ các kiểm tra nhị phân có trọng số của doctor trong sáu hạng mục (hướng dẫn, kiểm chứng, học tập, bảo mật, chi phí token, nền tảng); không có `--score` thì đầu ra doctor không đổi; cùng đầu vào cho cùng điểm.
- [x] `ac-6` (met): Sidecar manifest ghi thêm `sourceCommit` và `artifactSha256` của bản build (tùy chọn, bản cũ đọc như cũ), và `cli-version-skew` dùng chúng để phân biệt cùng phiên bản nhưng khác bản build; không dùng mạng, không ghi đường dẫn tuyệt đối.
- [x] `ac-7` (met): Người dùng đã chấp nhận rõ ràng thay đổi hợp đồng manifest (ghi trong decision), PRD, workflow và IMPLEMENTATION_PLAN mô tả điểm và các trường mới, migration test đọc manifest cũ, và `pnpm test:gates` xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 16:56:43 +07:00)
- [x] `chk-claude-hook` (focused): Test hook Claude toàn cục: hình dạng, nhận diện sở hữu, doctor — pass (2026-12-08 16:45:47 +07:00)
- [x] `chk-doctor-score` (focused): Test điểm doctor xác định, manifest có provenance và đọc bản cũ — pass (2026-12-08 16:54:12 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: tài liệu, hợp đồng đóng băng, kiến trúc — pass (2026-12-08 16:54:24 +07:00)

## Decisions

- **d-hook-form** — Chọn `shell: "powershell"` chỉ trên win32 thay vì dạng exec (`command: node` kèm `args` và đường dẫn tuyệt đối tới cli.js).
  - _Why:_ Docs Claude Code: dạng exec trên Windows cần command là tệp thực thi thật, shim `.cmd` của npm như `harnix` không chạy được; đường dẫn tuyệt đối lộ đường dẫn máy trong đầu ra setup và cũ đi khi gói cập nhật. PowerShell phân giải `harnix.cmd` qua PATHEXT; bản Claude Code cũ bỏ qua trường lạ.
- **d-research-first** — Trước khi implement slice hook phải làm một lượt harnix-research có giới hạn về mốc phiên bản Claude Code hỗ trợ trường `shell` của hook và đo thời gian khởi động PowerShell; nếu nguồn chính cho thấy trường không tồn tại ở bản stable thì replan thay vì làm tiếp.
  - _Why:_ Mốc phiên bản chưa tìm thấy trong nghiên cứu của epic; không được đoán.
- **d-contract-gate** — ac-6 đổi hợp đồng đóng băng (manifest sidecar); chỉ implement sau khi người dùng chấp nhận rõ ràng. Nếu bị từ chối thì gỡ ac-6 và phần liên quan của ac-7 ngay trong planning bằng `--remove-criterion`.
  - _Why:_ AGENTS.md: không đổi tên trường hay hợp đồng đóng băng nếu chưa cập nhật PRD, workflow, migration và test trong cùng thay đổi, và người dùng chưa chấp nhận phạm vi.
- **d-score-deterministic** — Điểm là hàm thuần của các finding và kiểm tra hiện có của doctor, trọng số cố định trong mã, không chấm lại bằng tay; chỉ hiện khi có `--score`.
  - _Why:_ Nguyên tắc của harness-audit trong AgentKit: script là nguồn sự thật; tránh thêm bề mặt sản phẩm mới ngoài doctor.
- **d-release** — Đây là member cuối theo thứ tự chạy: đóng epic bằng `pnpm version:sync 2.43.0 --fold-dev` và hợp nhất mọi mục changelog 2.43.0-dev.N; sau đó chạy harnix-review một lần trên toàn bộ diff của epic. Nếu member này bị hủy, đặt lại thứ tự bằng `--epic-order` để member cuối còn lại đóng epic.
  - _Why:_ Chính sách phiên bản và review của epic trong AGENTS.md.
- **dec-user-accepts-manifest** — Người dùng chấp nhận rõ ràng thay đổi hợp đồng manifest: thêm sourceCommit và artifactSha256 tùy chọn vào .harnix/.template-hashes.json (xác nhận 2026-12-08).
  - _Why:_ Để cli-version-skew phân biệt cùng phiên bản nhưng khác bản build; manifest cũ đọc như cũ.

## Residual risks

- **r-global-write** (high) — Đổi nội dung ghi vào thư mục người dùng (`~/.claude/settings.json`): mọi test phải dùng thư mục home dùng một lần được tiêm; không chạm profile thật; giữ nguyên nội dung người dùng tự thêm.
- **r-powershell-latency** (medium) — PowerShell khởi động chậm hơn bash trong khi hook UserPromptSubmit có timeout 5 giây; cần đo trên máy thật trước khi chốt.
- **r-installed-skew** (medium) — Bản đã cài dạng cũ phải được nâng bằng `update --global` hoặc `doctor --fix --global`; không bao giờ tự sửa trong `setup` lặng lẽ ngoài hợp đồng sở hữu.
- **r-frozen-contract** (high) — Thêm trường vào manifest là đổi hợp đồng đóng băng: cần stamp thời điểm build (tsup define), migration an toàn cho manifest cũ và đồng bộ PRD, workflow, IMPLEMENTATION_PLAN.
- **r-score-gaming** (low) — Điểm tổng có thể bị hiểu như mục tiêu; chỉ hiển thị khi có `--score` và luôn kèm 3 việc nên làm, không dùng làm cổng chặn.
- **risk-contradiction-heuristic** (low) — findContradicted so sánh phân cực theo cả túi từ: ghi chú chỉ thiếu một mệnh đề phủ định của luật có thể bị đếm là trái nghĩa; chỉ tăng bộ đếm và finding info, không xoá hay promote gì.
- **risk-shell-min-version** (low) — Mốc phiên bản Claude Code tối thiểu hỗ trợ trường hook shell chưa xác minh được từ nguồn chính; bản cũ có thể bỏ qua hoặc từ chối trường này.

## Evidence

- `chk-claude-hook` — pass (2026-12-08 16:45:47 +07:00): pnpm vitest run test/platform/claude-global.test.ts test/platform/claude-hook-shell.test.ts test/unit/core/doctor/claude-hook-shell-finding.test.ts test/workflow/doctor-finding-fixtures-project.tes... — exit 0
- `chk-doctor-score` — pass (2026-12-08 16:54:12 +07:00): pnpm vitest run test/unit/core/doctor test/unit/core/versions test/unit/core/managed test/unit/core/global/manifest.test.ts test/migration — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-08 16:54:24 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-08 16:56:43 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
