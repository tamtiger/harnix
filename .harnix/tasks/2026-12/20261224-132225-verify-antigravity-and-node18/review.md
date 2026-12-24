# Kiểm thật hook Antigravity và gói trên Node 18

- **ID:** 20261224-132225-verify-antigravity-and-node18
- **Mode:** full
- **Epic:** 20261224-132221-safe-data-trustworthy-lean
- **Status:** planning/planning
- **Created:** 2026-12-24 13:22:25 +07:00
- **Updated:** 2026-12-24 13:26:37 +07:00

**Verdict:** PENDING — 0/5 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/5 met or waived |
| Required checks | 0% | 0/7 passed |
| Residual risks | 1 | risk-agy-login: medium |

## Goal

Biết chắc hook Antigravity và gói trên Node 18 có chạy thật không, để người dùng quyết sàn Node và công cụ bằng số liệu

## Relevant paths

- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `scripts`
- `src/commands/internal-context.ts`
- `src/configurators/antigravity.ts`
- `src/core/platform`
- `test/platform/setup-antigravity.test.ts`
- `test/unit/core/platform`

## Relevant specs

- `.harnix/spec/guides/common.md`
- `.harnix/spec/guides/languages/typescript.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): Một phiên agy thật với profile dùng một lần cho biết plugin ở thư mục nào được nạp và PreInvocation có gọi harnix context hay không, bằng log của phiên đó
- [ ] `ac-2` (pending): Trạng thái hook Antigravity trong registry, doctor và PRD khớp với kết quả quan sát được
- [ ] `ac-3` (pending): Profile Antigravity thật của người dùng không đổi sau khi kiểm, và profile tạm cùng tiến trình agy đã được dọn
- [ ] `ac-4` (pending): Gói đã đóng, cài bằng Node hiện tại, chạy init, setup sáu nền tảng, status, preflight, run-check, context và repo-map trên Node 18 với home giả; script nêu tên lệnh lỗi và exit 1 nếu có
- [ ] `ac-5` (pending): Kết quả hai phép kiểm cùng khuyến nghị về sàn Node, vitest và công cụ build nằm trong docs/HARNESS_RESEARCH.md để người dùng quyết

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án — chưa chạy / not yet run
- [ ] `chk-antigravity` (focused): Adapter và registry Antigravity khớp kết quả quan sát — chưa chạy / not yet run
- [ ] `chk-exercise-agy` (focused): Exercise: agy thật với profile dùng một lần, so profile thật trước và sau — chưa chạy / not yet run
- [ ] `chk-exercise-node18` (focused): Exercise: gói đã đóng chạy trên Node 18 — chưa chạy / not yet run
- [ ] `check-lint` (full): Định dạng và ESLint — chưa chạy / not yet run
- [ ] `check-typecheck` (full): Kiểm kiểu — chưa chạy / not yet run
- [ ] `chk-docs` (focused): HARNESS_RESEARCH.md có mục kết quả và khuyến nghị — chưa chạy / not yet run

## Decisions

- **measure-node-first** — Chạy gói trên Node 18 trước, chưa đổi sàn Node, vitest hay tsup trong task này
  - _Why:_ Người dùng chốt 2026-12-24; nâng sàn là thay đổi phá vỡ tương thích và cần số liệu
- **allow-disposable-agy** — Được chạy agy thật với profile dùng một lần
  - _Why:_ Người dùng chốt 2026-12-24; tài liệu hiện hành không liệt kê PreInvocation cho plugin

## Residual risks

- **risk-agy-login** (medium) — Profile dùng một lần có thể đòi đăng nhập Antigravity. Khi đó dừng và nhờ người dùng đăng nhập; không chép credential từ profile thật.

## Evidence

_None recorded yet._
