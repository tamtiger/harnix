# Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance

- **ID:** 20261208-141752-claude-hook-without-bash
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** planning/planning
- **Created:** 2026-12-08 14:17:52 +07:00
- **Updated:** 2026-12-08 14:25:33 +07:00

**Verdict:** PENDING — 0/7 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/7 met or waived |
| Required checks | 0% | 0/4 passed |
| Residual risks | 5 | r-global-write: high, r-powershell-latency: medium, r-installed-skew: medium, r-frozen-contract: high, r-score-gaming: low |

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

## Acceptance criteria

- [ ] `ac-1` (pending): Trên win32, nhóm hook UserPromptSubmit `harnix-context` và nhóm PreToolUse `harnix-repo-map-hint` do configurator Claude sinh ra có `shell: "powershell"`; trên hệ điều hành khác đầu ra giữ nguyên từng byte so với hiện tại.
- [ ] `ac-2` (pending): Việc nhận diện quyền sở hữu nhóm hook nhận cả dạng cũ (không có `shell`) và dạng mới, nên `update --global` nâng bản đã cài tại chỗ mà không để lại hai nhóm và `uninstall --global` gỡ được cả hai dạng; nội dung người dùng tự thêm trong `settings.json` được giữ nguyên.
- [ ] `ac-3` (pending): `harnix doctor --global` không báo lỗi cho cả hai dạng; trên win32 với hook dạng cũ nó đưa ra finding mức info `claude-hook-shell-form` sửa được bằng `doctor --fix --global`; mã mới có trong `DOCTOR_FINDING_CODES` kèm fixture.
- [ ] `ac-4` (pending): Tài liệu nền tảng (PRD, AGENTS.md, README) mô tả dạng hook mới và nêu rõ điều chưa xác minh được từ nguồn chính (mốc phiên bản Claude Code tối thiểu của trường `shell`); không test nào chạm `~/.claude` thật.
- [ ] `ac-5` (pending): `harnix doctor --score` thêm trường `score` ({ overall, max, categories[], topActions[] tối đa 3 }) tính xác định từ các kiểm tra nhị phân có trọng số của doctor trong sáu hạng mục (hướng dẫn, kiểm chứng, học tập, bảo mật, chi phí token, nền tảng); không có `--score` thì đầu ra doctor không đổi; cùng đầu vào cho cùng điểm.
- [ ] `ac-6` (pending): Sidecar manifest ghi thêm `sourceCommit` và `artifactSha256` của bản build (tùy chọn, bản cũ đọc như cũ), và `cli-version-skew` dùng chúng để phân biệt cùng phiên bản nhưng khác bản build; không dùng mạng, không ghi đường dẫn tuyệt đối.
- [ ] `ac-7` (pending): Người dùng đã chấp nhận rõ ràng thay đổi hợp đồng manifest (ghi trong decision), PRD, workflow và IMPLEMENTATION_PLAN mô tả điểm và các trường mới, migration test đọc manifest cũ, và `pnpm test:gates` xanh.

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-claude-hook` (focused): Test hook Claude toàn cục: hình dạng, nhận diện sở hữu, doctor — chưa chạy / not yet run
- [ ] `chk-doctor-score` (focused): Test điểm doctor xác định, manifest có provenance và đọc bản cũ — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Các test hợp đồng nhanh: tài liệu, hợp đồng đóng băng, kiến trúc — chưa chạy / not yet run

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

## Residual risks

- **r-global-write** (high) — Đổi nội dung ghi vào thư mục người dùng (`~/.claude/settings.json`): mọi test phải dùng thư mục home dùng một lần được tiêm; không chạm profile thật; giữ nguyên nội dung người dùng tự thêm.
- **r-powershell-latency** (medium) — PowerShell khởi động chậm hơn bash trong khi hook UserPromptSubmit có timeout 5 giây; cần đo trên máy thật trước khi chốt.
- **r-installed-skew** (medium) — Bản đã cài dạng cũ phải được nâng bằng `update --global` hoặc `doctor --fix --global`; không bao giờ tự sửa trong `setup` lặng lẽ ngoài hợp đồng sở hữu.
- **r-frozen-contract** (high) — Thêm trường vào manifest là đổi hợp đồng đóng băng: cần stamp thời điểm build (tsup define), migration an toàn cho manifest cũ và đồng bộ PRD, workflow, IMPLEMENTATION_PLAN.
- **r-score-gaming** (low) — Điểm tổng có thể bị hiểu như mục tiêu; chỉ hiển thị khi có `--score` và luôn kèm 3 việc nên làm, không dùng làm cổng chặn.

## Evidence

_None recorded yet._
