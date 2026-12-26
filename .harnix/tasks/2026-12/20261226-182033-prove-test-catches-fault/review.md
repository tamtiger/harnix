# Tool chứng minh test bắt được lỗi trên bản sao cô lập

- **ID:** 20261226-182033-prove-test-catches-fault
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** completed/finishing
- **Created:** 2026-12-26 18:20:33 +07:00
- **Updated:** 2026-12-26 22:47:18 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 2 | r-copy-cost: medium, r-link-delete: high |

## Goal

Tool chứng minh test bắt được lỗi trên bản sao cô lập

## Relevant paths

- `AGENTS.md`
- `src/core/tools/registry.ts`
- `src/core/tools/safety.ts`
- `src/core/tools/types.ts`
- `src/skills/harnix-implement/SKILL.md`
- `src/skills/harnix-review/SKILL.md`
- `src/skills/harnix-verify/references/tools.md`
- `src/utils/tool-process.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +4 / -3 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `src/core/tools/args.ts` | modified | +3 / -1 |
| `src/core/tools/prove-test.ts` | added | - |
| `src/core/tools/prove/copy.ts` | added | - |
| `src/core/tools/prove/mutations.ts` | added | - |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/types.ts` | modified | +4 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/references/tools.md` | modified | +2 / -1 |
| `src/utils/check-runner.ts` | modified | +5 / -2 |
| `src/utils/tool-process.ts` | modified | +6 / -1 |
| `test/support/tool-run.ts` | modified | +2 / -1 |
| `test/unit/core/tools/args.test.ts` | modified | +6 / -0 |
| `test/unit/core/tools/prove-test.test.ts` | added | - |
| `test/unit/core/tools/prove/copy.test.ts` | added | - |
| `test/unit/core/tools/prove/mutations.test.ts` | added | - |
| `test/unit/utils/tool-process.test.ts` | modified | +6 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): `harnix tool prove-test --revert <file> -- <lệnh test>` chạy lệnh trên bản sao mà `<file>` ở nội dung của HEAD, và trả `caught: true` khi test đỏ, `caught: false` khi test vẫn xanh
- [x] `ac-2` (met): `--swap <file JSON>` áp từng cặp tìm và thay lên bản sao, mỗi đột biến chạy riêng và có kết quả riêng; chuỗi tìm không xuất hiện đúng một lần thì báo lỗi và không chạy
- [x] `ac-3` (met): Lệnh test được chạy trên bản sao chưa đổi trước; nếu đã đỏ thì tool báo `baseline-red` và không kết luận gì
- [x] `ac-4` (met): Sau khi chạy xong, lỗi, quá giờ hoặc bị ngắt, `git status` và nội dung mọi file của cây làm việc giống hệt trước khi chạy
- [x] `ac-5` (met): Bản sao nằm dưới `.harnix/tmp/`, được xóa khi xong; bản sao sót lại do bị ngắt được dọn ở lần chạy sau
- [x] `ac-6` (met): Thư mục phụ thuộc bị git bỏ qua chỉ được nối vào bản sao khi người gọi nêu `--link <thư mục>`; việc xóa bản sao không xóa nội dung thư mục đó
- [x] `ac-7` (met): Đường dẫn ra ngoài thư mục làm việc, qua symlink hoặc junction, bị từ chối

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 22:45:53 +07:00)
- [x] `chk-prove` (focused): Chứng minh test bắt lỗi trên bản sao, cây làm việc không đổi — pass (2026-12-26 22:42:45 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-26 22:46:47 +07:00)
- [x] `chk-types` (full): Kiểm kiểu TypeScript — pass (2026-12-26 22:46:56 +07:00)

## Decisions

- **d-isolated-copy** — Chạy trên bản sao dưới `.harnix/tmp/`, không sửa tại chỗ
  - _Why:_ Sửa tại chỗ nhanh hơn nhưng mất điện hoặc bị ngắt có thể để lại mã sai trong cây của người dùng
- **d-boundary** — Nới ranh giới kho tool: thêm một tool được ghi, chỉ dưới `.harnix/tmp/`
  - _Why:_ AGENTS.md hiện chỉ cho `knowledge` ghi cache; việc duyệt epic là quyết định của người dùng cho điểm này
- **trace-door** — Cửa hai chiều: gỡ tool là trở về như cũ
  - _Why:_ Không đổi dữ liệu lưu, schema hay hành vi của tool đang có

## Residual risks

- **r-copy-cost** (medium) — Bản sao của dự án lớn (Rust, monorepo) chậm vì phải build lại. Dấu hiệu: lần chạy thử trên repo Rust tạm lâu hơn 3 lần chạy tại chỗ. Giảm thiểu: `--link` cho thư mục phụ thuộc và chuyển biến môi trường build. Dừng: nếu vẫn chậm hơn 3 lần thì báo người dùng trước khi phát hành
- **r-link-delete** (high) — Xóa bản sao đi theo junction và xóa phụ thuộc thật. Dấu hiệu: test ac-6 đỏ. Giảm thiểu: gỡ liên kết trước khi xóa. Dừng: không phát hành nếu ac-6 chưa xanh trên Windows

## Evidence

- `chk-prove` — pass (2026-12-26 22:42:45 +07:00): pnpm exec vitest run test/unit/core/tools test/safety test/workflow/tool-guide.test.ts test/workflow/tool-exercise.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-26 22:45:53 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-26 22:46:47 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-26 22:46:56 +07:00): pnpm typecheck — exit 0
