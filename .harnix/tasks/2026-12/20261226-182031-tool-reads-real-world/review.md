# Tool đọc đúng OpenCode mới, thấy server localhost và lấy được trường JSON

- **ID:** 20261226-182031-tool-reads-real-world
- **Mode:** full
- **Epic:** 20261226-182030-tools-agents-find-and-trust
- **Status:** completed/finishing
- **Created:** 2026-12-26 18:20:31 +07:00
- **Updated:** 2026-12-26 22:21:07 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 9/9 met or waived |
| Required checks | 100% | 7/7 passed |
| Residual risks | 1 | r-opencode-schema: medium |

## Goal

Tool đọc đúng OpenCode mới, thấy server localhost và lấy được trường JSON

## Relevant paths

- `scripts/audit/adapters/opencode.mjs`
- `src/core/tools/peek.ts`
- `src/core/tools/port-who.ts`
- `src/core/tools/session/opencode.ts`
- `src/core/tools/with-server.ts`
- `src/skills/harnix-verify/references/tools.md`
- `src/utils/tool-port.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/prompts/session-audit-tools-and-guides.md` | added | - |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/adapters/opencode.mjs` | modified | +38 / -13 |
| `src/core/tools/json-select.ts` | added | - |
| `src/core/tools/peek.ts` | modified | +60 / -17 |
| `src/core/tools/port-who.ts` | modified | +2 / -2 |
| `src/core/tools/session/opencode.ts` | modified | +104 / -48 |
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
| `src/skills/harnix-verify/references/tools.md` | modified | +1 / -1 |
| `src/utils/tool-port.ts` | modified | +9 / -2 |
| `test/support/audit-fixtures.ts` | modified | +30 / -0 |
| `test/unit/core/tools/json-select.test.ts` | added | - |
| `test/unit/core/tools/peek.test.ts` | modified | +60 / -0 |
| `test/unit/core/tools/port-who.test.ts` | modified | +17 / -0 |
| `test/unit/core/tools/session/opencode.test.ts` | modified | +79 / -0 |
| `test/unit/utils/tool-port.test.ts` | modified | +17 / -0 |
| `test/workflow/audit/opencode-adapter.test.ts` | modified | +71 / -1 |

## Acceptance criteria

- [x] `ac-1` (met): Với kho OpenCode bố cục mới, `harnix tool session-report --platform opencode` đếm đúng số session, lượt, lệnh và lỗi tool trong cửa sổ
- [x] `ac-2` (met): Session OpenCode có ở cả bố cục cũ và mới chỉ được đếm một lần; kho chỉ có bố cục cũ vẫn cho số như bản 3.1.1
- [x] `ac-3` (met): Kho OpenCode có bố cục lạ trả lý do không đọc được thay vì báo 0 session
- [x] `ac-4` (met): `node scripts/audit-agent-usage.mjs --agent opencode` đọc được session bố cục mới
- [x] `ac-5` (met): `harnix tool with-server` nhận ra server chỉ nghe `::1` và chạy lệnh con; server nghe `127.0.0.1` vẫn chạy như cũ
- [x] `ac-6` (met): `harnix tool port-who` và `with-server` cho cùng câu trả lời về một port chỉ bận trên `::1`
- [x] `ac-7` (met): `harnix tool peek <file> --select <đường dẫn>` in đúng giá trị tại đường dẫn, gồm chỉ số mảng và `[]` cho mọi phần tử; đường dẫn không có thì thoát khác 0 và nêu các khóa có thật ở mức gần nhất
- [x] `ac-8` (met): `harnix tool peek -` đọc JSON từ stdin, nên `harnix status --checks | harnix tool peek - --select <đường dẫn>` chạy được
- [x] `ac-9` (met): Giá trị giống secret vẫn bị che trong output của `--select`; JSON lớn hơn phần mẫu 1 MB được từ chối kèm lý do thay vì trả kết quả thiếu

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-26 22:19:47 +07:00)
- [x] `chk-opencode` (focused): Đọc OpenCode bố cục cũ, mới, lẫn lộn và lạ — pass (2026-12-26 22:17:12 +07:00)
- [x] `chk-server` (focused): Dò port trên cả IPv4 và IPv6 của máy này — pass (2026-12-26 22:17:16 +07:00)
- [x] `chk-peek` (focused): Lấy trường JSON từ file và stdin — pass (2026-12-26 22:17:19 +07:00)
- [x] `chk-lint` (full): Lint và định dạng — pass (2026-12-26 22:20:24 +07:00)
- [x] `chk-types` (full): Kiểm kiểu TypeScript — pass (2026-12-26 22:20:34 +07:00)
- [x] `chk-exercise` (focused): Exercise: chạy ba tool từ bản build trên kho OpenCode thật, server chỉ nghe ::1 và output của harnix — pass (2026-12-26 22:17:06 +07:00)

## Decisions

- **d-opencode-union** — Hợp hai bố cục OpenCode theo id và ưu tiên bản mới
  - _Why:_ Trên máy thật có 130 session cũ, 127 mới, 75 id trùng: chỉ đọc một bảng thì thiếu, cộng cả hai thì đếm hai lần
- **d-peek-flag** — Thêm cờ cho `peek` thay vì tool mới
  - _Why:_ Cùng việc xem JSON; thêm một tool làm danh mục dài thêm mà agent vốn đã khó tìm

## Residual risks

- **r-opencode-schema** (medium) — OpenCode đổi bố cục lần nữa. Dấu hiệu: tool báo lý do không đọc được. Giảm thiểu: ac-3. Dừng: khi cần đọc bảng ngoài ba bảng đã nêu

## Evidence

- `chk-exercise` — pass (2026-12-26 22:17:06 +07:00): mode: full; chạy bản build: session-report đọc kho OpenCode thật ra 35 phiên và 2227 lệnh, khớp phép đếm SQL độc lập; with-server chạy được với server chỉ nghe ::1 và port-who nêu đúng tiến trình; status --checks nối vào peek - --select trả đúng giá trị, đường dẫn sai thoát 1 và nêu khóa có thật
- `chk-opencode` — pass (2026-12-26 22:17:12 +07:00): pnpm exec vitest run test/unit/core/tools/session test/unit/core/tools/session-report.test.ts test/workflow/audit — exit 0
- `chk-server` — pass (2026-12-26 22:17:16 +07:00): pnpm exec vitest run test/unit/utils/tool-port.test.ts test/unit/core/tools/with-server.test.ts test/unit/core/tools/port-who.test.ts — exit 0
- `chk-peek` — pass (2026-12-26 22:17:19 +07:00): pnpm exec vitest run test/unit/core/tools/peek.test.ts test/unit/core/tools/registry.test.ts test/unit/core/tools/help.test.ts — exit 0
- `check-suite` — pass (2026-12-26 22:19:47 +07:00): pnpm test — exit 0
- `chk-lint` — pass (2026-12-26 22:20:24 +07:00): pnpm lint — exit 0
- `chk-types` — pass (2026-12-26 22:20:34 +07:00): pnpm typecheck — exit 0
