# Nhắc dùng repo-map sau lần grep đầu tiên trên Kiro và Antigravity

**Kết luận:** Đã xong, đạt 7/7 tiêu chí, 7/7 check bắt buộc.

- **ID:** `20261228-171149-repo-map-nudge-kiro-antigravity` (full, completed/finishing)
- **Tạo:** 2026-12-28 17:11:49 +07:00
- **Cập nhật:** 2026-12-29 10:27:31 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Agent trên Kiro và Antigravity nhận lời nhắc harnix repo-map ngay sau khi tìm một symbol bằng grep, mà không lệnh nào bị chặn.

## Tiêu chí

- [x] `ac-1` (đạt): Trên Kiro, sau khi agent tìm một định danh bằng lệnh shell hoặc grep_search, hook PostToolUse đưa một dòng nhắc repo-map vào context, không chặn lệnh, một lần mỗi phiên.
  - Kiểm bằng: `chk-hook`
- [x] `ac-2` (đạt): Trên Antigravity, sau lần tìm như vậy, lần gọi model kế tiếp nhận một dòng nhắc repo-map qua PreInvocation, không chặn lệnh, một lần mỗi hội thoại.
  - Kiểm bằng: `chk-hook`
- [x] `ac-3` (đạt): git grep <định danh> chạy qua PowerShell được nhận diện là tìm symbol, trên cả Claude Code, Kiro và Antigravity.
  - Kiểm bằng: `chk-hint`
- [x] `ac-4` (đạt): Hook tool im lặng với exit 0 khi tìm chữ thường, ngoài project Harnix, stdin hỏng hoặc lỗi cache, và không lưu nội dung lệnh.
  - Kiểm bằng: `chk-hook`
- [x] `ac-5` (đạt): Tip repo-map trong hook context là câu mệnh lệnh và mọi trần token giữ nguyên.
  - Kiểm bằng: `chk-hook`, `chk-gates`
- [x] `ac-6` (đạt): update --global nâng hook cũ chưa bị sửa lên bản mới, uninstall --global gỡ được, file người dùng đã sửa được giữ nguyên.
  - Kiểm bằng: `chk-platform`
- [x] `ac-7` (đạt): facts, AGENTS.md, PRD, maintainer reference và CHANGELOG mô tả đúng hook mới, phiên bản là 3.3.8.
  - Kiểm bằng: `chk-gates`

## Check

- [x] `check-lint`: Lint của dự án phải xanh — đạt (2026-12-29 10:19:18 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0 _(đã chạy 1 lần trước đó, 1 lần không đạt)_
- [x] `check-suite`: Toàn bộ test của dự án phải xanh — đạt (2026-12-29 10:22:05 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-hint` — đạt (2026-12-29 10:19:21 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/commands/pretool-hint.test.ts`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-hook` — đạt (2026-12-29 10:19:25 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/commands/internal-context-cli.test.ts test/unit/commands/internal-context.test.ts`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-platform` — đạt (2026-12-29 10:19:31 +07:00)
  - Lệnh: `pnpm exec vitest run test/platform`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-gates` — đạt (2026-12-29 10:19:42 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-typecheck` — đạt (2026-12-29 10:19:51 +07:00)
  - Lệnh: `pnpm run typecheck`
  - Kết quả: pnpm typecheck — exit 0

## Quyết định

- **no-block**: Không chặn lệnh: Kiro dùng PostToolUse additionalContext, Antigravity dùng marker rồi PreInvocation.
  - Vì sao: Probe thật ngày 2026-12-28: cả hai kênh đến được model mà không cần deny hay exit 2.
- **scope-platforms**: Codex, OpenCode và Cursor để ngoài task.
  - Vì sao: Không thử được trên máy; OpenCode và Cursor đang hookless theo ranh giới sản phẩm.

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 14 | +14 / -14 |
| `test/unit/` | 6 | +253 / -4 |
| `./` | 4 | +10 / -4 |
| `src/commands/` | 4 | +101 / -12 |
| `src/core/` | 4 | +81 / -3 |
| `docs/` | 3 | +6 / -5 |
| `src/` | 2 | +4 / -4 |
| `src/configurators/` | 2 | +19 / -0 |
| `test/platform/` | 2 | +97 / -0 |
| `scripts/` | 1 | +14 / -9 |
| `src/utils/` | 1 | +2 / -0 |
| `test/safety/` | 1 | +20 / -1 |

<details>
<summary>Từng file (44)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `AGENTS.md` | sửa | +2 / -2 |
| `CHANGELOG.md` | sửa | +6 / -0 |
| `README.md` | sửa | +1 / -1 |
| `docs/HARNIX_PRD.md` | sửa | +3 / -3 |
| `docs/IMPLEMENTATION_PLAN.md` | sửa | +2 / -2 |
| `docs/MAINTAINER_REFERENCE.md` | sửa | +1 / -0 |
| `package.json` | sửa | +1 / -1 |
| `scripts/scan-release-assertions.mjs` | sửa | +14 / -9 |
| `src/cli-workflow-commands.ts` | sửa | +2 / -2 |
| `src/cli.ts` | sửa | +2 / -2 |
| `src/commands/internal-context-cli.ts` | sửa | +28 / -0 |
| `src/commands/internal-context.ts` | sửa | +12 / -4 |
| `src/commands/posttool-hint.ts` | mới | +50 / -0 |
| `src/commands/pretool-hint.ts` | sửa | +11 / -8 |
| `src/configurators/antigravity.ts` | sửa | +7 / -0 |
| `src/configurators/kiro.ts` | sửa | +12 / -0 |
| `src/core/context/effective-context.ts` | sửa | +1 / -1 |
| `src/core/context/search-reminder.ts` | mới | +65 / -0 |
| `src/core/context/session-cache.ts` | sửa | +3 / -2 |
| `src/core/platform/facts.ts` | sửa | +12 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | sửa | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | sửa | +1 / -1 |
| `src/utils/bounded-input.ts` | sửa | +2 / -0 |
| `test/platform/global-adapters.test.ts` | sửa | +14 / -0 |
| `test/platform/search-reminder-hook-upgrade.test.ts` | mới | +83 / -0 |
| `test/safety/release-scanner.test.ts` | sửa | +20 / -1 |
| `test/unit/cli.test.ts` | sửa | +34 / -2 |
| `test/unit/commands/internal-context-cli.test.ts` | sửa | +108 / -1 |
| `test/unit/commands/posttool-hint.test.ts` | mới | +50 / -0 |
| `test/unit/commands/pretool-hint.test.ts` | sửa | +9 / -0 |
| `test/unit/core/context/effective-context.test.ts` | sửa | +1 / -1 |
| `test/unit/core/context/search-reminder.test.ts` | mới | +51 / -0 |

</details>

## Phạm vi đã khai

`AGENTS.md`, `CHANGELOG.md`, `docs`, `package.json`, `src/commands`, `src/configurators`, `src/core/context`, `src/core/platform`, `test`
