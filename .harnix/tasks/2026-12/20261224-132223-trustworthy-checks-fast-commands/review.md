# Bằng chứng tin được, suite ổn định và lệnh nhanh

- **ID:** 20261224-132223-trustworthy-checks-fast-commands
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** planning/planning
- **Created:** 2026-12-24 13:22:23 +07:00
- **Updated:** 2026-12-24 13:26:36 +07:00

**Verdict:** PENDING — 0/12 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/12 met or waived |
| Required checks | 0% | 0/11 passed |
| Residual risks | 2 | risk-timeout-environment: medium, risk-over-refuse: medium |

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
- `src/core/journal`
- `src/core/repo-map/graph.ts`
- `src/core/workflow/check-output.ts`
- `src/core/workflow/epic-context.ts`
- `src/core/workflow/suite-gate.ts`
- `src/skills`
- `src/templates/harnix/workflow.ts`
- `test`
- `vitest.config.ts`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): pnpm run test exit 0 ba lần liên tiếp trên máy này, không test nào chạm timeout 20 giây và coverage đạt sàn hiện tại
- [ ] `ac-2` (pending): Số test và assertion không giảm, testTimeout toàn cục vẫn là 20 giây, và nguyên nhân đo được của timeout ghi trong test/README.md
- [ ] `ac-3` (pending): --run-check từ chối ghi evidence khi dotnet test --filter không khớp test nào
- [ ] `ac-4` (pending): --run-check từ chối output 0 test của cargo, go, mocha, gradle, phpunit và rspec
- [ ] `ac-5` (pending): Lần chạy có ít nhất một package xanh vẫn được ghi pass dù package khác không có test, gồm go test ./... có một dòng ok và một dòng [no test files]
- [ ] `ac-6` (pending): Lần đỏ có tổng kết của test runner được ghi fail dù output có chữ command not found; lệnh thật sự không tồn tại vẫn báo could not start
- [ ] `ac-7` (pending): status, preflight và resume --next đọc mỗi task.json tối đa một lần khi tìm epic, kết quả giữ nguyên kể cả epic có order riêng, epic hỏng và epic rỗng
- [ ] `ac-8` (pending): repo-map --query phân giải mỗi tên import của package một lần cho mỗi đồ thị và trả kết quả giống trước
- [ ] `ac-9` (pending): Danh sách skill tối đa 520 token và có test đỏ khi vượt trần; sàn skill-routing không giảm
- [ ] `ac-10` (pending): Suite gate có test cho nhánh tên thư mục nguồn, và init.test.ts kiểm đúng lỗi ENOENT thay cho rejects.toBeDefined
- [ ] `ac-11` (pending): packageManager ghim pnpm từ 11.11.0 trở lên và pnpm install --frozen-lockfile exit 0
- [ ] `ac-12` (pending): Task sửa lỗi không có decision, risk hay finding khi finish không sinh ghi chú nào; ghi chú cũ vẫn đọc được; bốn export không dùng đã gỡ

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án — chưa chạy / not yet run
- [ ] `chk-slow-files` (focused): 13 file từng timeout xanh 3 lần liên tiếp với cấu hình mặc định — chưa chạy / not yet run
- [ ] `chk-check-output` (focused): Phân loại 0 test, lần xanh lẫn package không test, lần đỏ thật và lỗi khởi động — chưa chạy / not yet run
- [ ] `chk-exercise-zero-test` (focused): Exercise: --run-check qua CLI với output đã ghi từ dotnet thật và mẫu go nhiều package — chưa chạy / not yet run
- [ ] `chk-scans` (focused): Đếm lượt đọc task và lượt phân giải import bằng loader tiêm vào; golden giữ nguyên — chưa chạy / not yet run
- [ ] `chk-gaps` (focused): Suite gate, init, trần danh sách skill và nguồn sinh bài học — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Test hợp đồng nhanh, gồm sàn skill-routing và cấu trúc test — chưa chạy / not yet run
- [ ] `chk-frozen-install` (focused): Lockfile cài được với pnpm mới — chưa chạy / not yet run
- [ ] `check-lint` (full): Định dạng và ESLint — chưa chạy / not yet run
- [ ] `check-typecheck` (full): Kiểm kiểu, bắt import tới export đã gỡ — chưa chạy / not yet run
- [ ] `chk-suite-repeat` (full): Suite đầy đủ xanh hai lần liên tiếp; cùng check-suite là ba lần — chưa chạy / not yet run

## Decisions

- **merge-five-drafts** — Gộp timeout suite, phân loại output, vòng lặp thừa, gate hở và gỡ mã thừa vào một task Full, mỗi phần một slice
  - _Why:_ Người dùng yêu cầu ít task Full thay cho nhiều task Lite; các phần cùng cổng pnpm run test
- **suite-first** — Slice timeout làm trước, các slice sau dựa vào suite xanh
  - _Why:_ Mọi task đều phải qua pnpm run test

## Residual risks

- **risk-timeout-environment** (medium) — Timeout có thể do phần mềm diệt virus hoặc tải máy. Dấu hiệu: số đo I/O lệch lớn giữa các lần. Khi đó dừng slice này và hỏi người dùng về số worker; các slice khác vẫn làm được.
- **risk-over-refuse** (medium) — Mẫu 0 test quá rộng chặn nhầm lần xanh thật. Mỗi mẫu phải có một ca dương và một ca âm; cargo, gradle, phpunit, rspec chỉ có mẫu soạn theo tài liệu, chưa chạy runner thật.

## Evidence

_None recorded yet._
