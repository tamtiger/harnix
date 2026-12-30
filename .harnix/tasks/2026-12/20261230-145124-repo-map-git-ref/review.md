# repo-map đọc được một git ref khác

**Kết luận:** Đã xong, đạt 4/4 tiêu chí, 3/3 check bắt buộc.

- **ID:** `20261230-145124-repo-map-git-ref` (full, completed/finishing)
- **Epic:** `20261230-145121-cut-agent-errors-and-noise`
- **Tạo:** 2026-12-30 14:51:24 +07:00
- **Cập nhật:** 2026-12-30 16:11:42 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Agent tìm được symbol chỉ có trên nhánh khác, ví dụ origin/ci, mà không phải checkout.

## Tiêu chí

- [x] `ac-1` (met): harnix repo-map --refs <symbol> --ref <git-ref> trả nơi khai báo và dùng symbol theo nội dung tại ref đó.
  - Kiểm bằng: `chk-ref`
- [x] `ac-2` (met): harnix repo-map --outline <path> --ref <git-ref> đọc được file chỉ tồn tại ở ref đó.
  - Kiểm bằng: `chk-ref`
- [x] `ac-3` (met): Dùng --ref không đổi working tree, index, nhánh hiện tại và cache repo-map của working tree.
  - Kiểm bằng: `chk-ref`
- [x] `ac-4` (met): Ref không tồn tại cho lỗi nêu cần git fetch trước; Harnix không tự fetch.
  - Kiểm bằng: `chk-ref`

## Check

- [x] `check-suite`: Toàn bộ test của dự án phải xanh — pass (2026-12-30 16:11:07 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 1 lần trước đó, 1 lần fail)_
- [x] `chk-ref`: repo-map đọc theo git ref — pass (2026-12-30 16:08:46 +07:00)
  - Lệnh: `pnpm vitest run test/unit/core/repo-map test/unit/cli-repo-map-command.test.ts test/unit/cli-repo-map-options.test.ts --coverage.enabled=false`
  - Kết quả: exit 0 _(đã chạy 1 lần trước đó)_
- [x] `check-static`: Lint và format sạch — pass (2026-12-30 16:11:38 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 14 | +14 / -14 |
| `./` | 4 | +40 / -34 |
| `src/core/` | 4 | +198 / -28 |
| `docs/` | 3 | +3 / -2 |
| `src/` | 2 | +16 / -0 |
| `src/commands/` | 2 | +44 / -0 |
| `test/unit/` | 1 | +124 / -0 |
| `test/workflow/` | 1 | +1 / -0 |

<details>
<summary>Từng file (31)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +32 / -32 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/MAINTAINER_REFERENCE.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-repo-map-command.ts` | modified | +1 / -0 |
| `src/cli-repo-map-options.ts` | modified | +15 / -0 |
| `src/commands/repo-map-internal.ts` | modified | +2 / -0 |
| `src/commands/repo-map-ref.ts` | added | +42 / -0 |
| `src/core/repo-map/at-ref.ts` | added | +155 / -0 |
| `src/core/repo-map/extract.ts` | modified | +1 / -1 |
| `src/core/repo-map/outline.ts` | modified | +20 / -12 |
| `src/core/repo-map/refs.ts` | modified | +22 / -15 |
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
| `test/unit/core/repo-map/at-ref.test.ts` | added | +124 / -0 |
| `test/workflow/cli-contract.test.ts` | modified | +1 / -0 |

</details>
