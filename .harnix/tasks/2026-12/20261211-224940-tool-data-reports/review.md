# Nhóm tool đọc dữ liệu và báo cáo

- **ID:** 20261211-224940-tool-data-reports
- **Mode:** full
- **Epic:** 20261211-224936-harnix-tool-suite
- **Status:** completed/finishing
- **Created:** 2026-12-11 22:49:40 +07:00
- **Updated:** 2026-12-12 09:42:13 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 4/4 met or waived |
| Required checks | 100% | 8/8 passed |
| Residual risks | 4 | r1-transcript-format-drift: medium, r2-privacy: high, r1-session-report-unverified: low, r2-smoke-tarball-not-run: low |

## Goal

Thêm ba tool đọc dữ liệu: peek, office-text (docx, xlsx bằng node:zlib) và session-report có ma trận hỗ trợ trung thực theo từng nền tảng Harnix.

## Relevant paths

- `README.md`
- `scripts/audit/adapters/antigravity.mjs`
- `scripts/audit/adapters/claude.mjs`
- `scripts/audit/adapters/codex.mjs`
- `scripts/audit/adapters/kiro.mjs`
- `scripts/audit/adapters/opencode.mjs`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-tool.mjs`
- `src/commands/tool.ts`
- `src/core/tools/**`
- `src/templates/harnix/**`
- `test/unit/core/tools/**`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -1 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +30 / -29 |
| `docs/HARNIX_PRD.md` | modified | +3 / -0 |
| `eslint.config.mjs` | modified | +8 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-tool.mjs` | added | - |
| `scripts/pack-check.mjs` | modified | +5 / -0 |
| `scripts/smoke-tarball.mjs` | modified | +16 / -1 |
| `src/cli-program.ts` | modified | +2 / -0 |
| `src/cli-tool-command.ts` | added | - |
| `src/commands/tool.ts` | added | - |
| `src/core/tools/args.ts` | added | - |
| `src/core/tools/browser.ts` | added | - |
| `src/core/tools/command-line.ts` | added | - |
| `src/core/tools/e2e-all.ts` | added | - |
| `src/core/tools/env-check.ts` | added | - |
| `src/core/tools/guard-rules.ts` | added | - |
| `src/core/tools/guard.ts` | added | - |
| `src/core/tools/lockfile-sources.ts` | added | - |
| `src/core/tools/office-text.ts` | added | - |
| `src/core/tools/peek.ts` | added | - |
| `src/core/tools/port-who.ts` | added | - |
| `src/core/tools/precommit-rules.ts` | added | - |
| `src/core/tools/precommit.ts` | added | - |
| `src/core/tools/redact.ts` | added | - |
| `src/core/tools/registry.ts` | added | - |
| `src/core/tools/run-summary.ts` | added | - |
| `src/core/tools/run.ts` | added | - |
| `src/core/tools/safety.ts` | added | - |
| `src/core/tools/script-runner.ts` | added | - |
| `src/core/tools/session-report.ts` | added | - |
| `src/core/tools/session/antigravity.ts` | added | - |
| `src/core/tools/session/claude.ts` | added | - |
| `src/core/tools/session/codex.ts` | added | - |
| `src/core/tools/session/cursor.ts` | added | - |
| `src/core/tools/session/kiro.ts` | added | - |
| `src/core/tools/session/opencode.ts` | added | - |
| `src/core/tools/session/types.ts` | added | - |
| `src/core/tools/text-check.ts` | added | - |
| `src/core/tools/text-files.ts` | added | - |
| `src/core/tools/types.ts` | added | - |
| `src/core/tools/with-server.ts` | added | - |
| `src/core/tools/zip-reader.ts` | added | - |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |

_(57 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): harnix tool peek <file> [--rows <n>] in JSON cấu trúc của file JSON, NDJSON, CSV hoặc log lớn (loại, số dòng hoặc bản ghi, khóa hoặc cột phổ biến kèm kiểu, tối đa n mẫu đã cắt gọn); không đọc cả file vào bộ nhớ khi vượt giới hạn; chỉ đọc.
- [x] `ac-2` (met): harnix tool office-text <file> đọc .docx (đoạn, tiêu đề, bảng) và .xlsx (tên sheet, ô theo bảng, giới hạn hàng) ra Markdown bằng node:zlib, không thêm thư viện; từ chối file vượt giới hạn giải nén (chống zip bomb), bỏ qua macro và liên kết ngoài; .pdf trả lỗi rõ ràng là chưa hỗ trợ.
- [x] `ac-3` (met): harnix tool session-report [--platform <tên>] [--since <ngày>] báo cáo dùng agent từ transcript cục bộ (số phiên, lệnh, lỗi, lần nạp skill, và token chỉ ở nền tảng có ghi) cho từng nền tảng Harnix hỗ trợ (claude, codex, kiro, antigravity, opencode, cursor); nền tảng không có dữ liệu hoặc chưa đọc được trả supported:false kèm lý do, không bao giờ đoán số; chỉ đọc, không in prompt, đường dẫn máy hay nội dung tin nhắn.
- [x] `ac-4` (met): Bề mặt đồng bộ cho ba tool: catalog audit, README, mẫu hướng dẫn agent, ngân sách token, tài liệu nói rõ phạm vi hỗ trợ của session-report; pnpm test:gates xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án — pass (2026-12-12 09:41:05 +07:00)
- [x] `chk-tool-peek` (focused): Tool peek — pass (2026-12-12 09:38:18 +07:00)
- [x] `chk-tool-office-text` (focused): Tool office-text — pass (2026-12-12 09:38:22 +07:00)
- [x] `chk-tool-session-report` (focused): Tool session-report: từng nền tảng, nền tảng thiếu dữ liệu — pass (2026-12-12 09:38:15 +07:00)
- [x] `chk-tool-gates` (focused): Test hợp đồng: catalog audit, docs, ngân sách token — pass (2026-12-12 09:38:46 +07:00)
- [x] `chk-exercise-tool` (focused): Exercise: chạy dist/cli.js tool thật cho ba tool trên dữ liệu mẫu tạm — pass (2026-12-12 09:38:32 +07:00)
- [x] `chk-lint` (full): Lint và format — pass (2026-12-12 09:41:44 +07:00)
- [x] `chk-typecheck` (full): Typecheck — pass (2026-12-12 09:41:53 +07:00)

## Decisions

- **d1-session-report-honest-matrix** — session-report chỉ báo token và chi phí ở nền tảng có ghi dữ liệu đó; mỗi nền tảng có supported true hoặc false kèm lý do; slice đầu của member là khảo sát định dạng transcript từng nền tảng trước khi viết đọc.
  - _Why:_ Các adapter của scripts/audit chỉ đếm sự kiện và số ký tự; chưa có adapter nào đọc token và Cursor chưa có adapter.
- **d2-office-text-no-new-dependency** — office-text đọc zip bằng node:zlib và phân tích XML bằng mã tự viết, không thêm runtime dependency; pdf để sau.
  - _Why:_ Package chỉ cho phép web-tree-sitter là runtime dependency thêm; docx và xlsx là zip cộng XML.
- **trace-door** — Cổng một chiều: lệnh công khai harnix tool và danh mục tool thành hợp đồng sau phát hành; Full, đã chạy pass 2 và 3.
  - _Why:_ Mỗi tool nằm sau một registry nên gỡ hoặc ẩn từng tool được trước khi phát hành bản minor; hợp đồng chung ở spec.md của Epic.

## Residual risks

- **r1-transcript-format-drift** (medium) — Định dạng transcript của từng nền tảng không có tài liệu công khai và có thể đổi; session-report có thể hỏng khi nền tảng cập nhật. (Mitigation: Đọc phòng thủ, bỏ qua dòng lạ, trả supported:false thay vì đoán; test bằng fixture; ghi phiên bản đã khảo sát.)
- **r2-privacy** (high) — Transcript chứa prompt, đường dẫn và có thể có secret. (Mitigation: Chỉ trả số đếm, không bao giờ in prompt, nội dung tin nhắn, đường dẫn máy hay tên ngoài danh mục; test quyền riêng tư như test/workflow/audit/privacy.test.ts.)
- **r1-session-report-unverified** (low) — session-report: Codex lệnh shell và token, Kiro, Antigravity và OpenCode chỉ kiểm bằng fixture và khảo sát tên trường trên máy này; Cursor không có định dạng đã kiểm nên trả supported:false; số liệu có thể lệch khi nền tảng đổi định dạng.
- **r2-smoke-tarball-not-run** (low) — smoke:tarball chưa chạy cho cả Epic vì cần registry; pack:check đã qua một lần ở member 1. Cần chạy trước khi phát hành.

## Evidence

- `chk-tool-peek` — pass (2026-12-12 09:38:18 +07:00): pnpm exec vitest run test/unit/core/tools/peek.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-office-text` — pass (2026-12-12 09:38:22 +07:00): pnpm exec vitest run test/unit/core/tools/office-text.test.ts test/unit/core/tools/zip-reader.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-session-report` — pass (2026-12-12 09:38:15 +07:00): pnpm exec vitest run test/unit/core/tools/session-report.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-tool-gates` — pass (2026-12-12 09:38:46 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-tool` — pass (2026-12-12 09:38:32 +07:00): node scripts/exercise-tool.mjs data — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-12 09:41:05 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-lint` — pass (2026-12-12 09:41:44 +07:00): pnpm lint — exit 0
- `chk-typecheck` — pass (2026-12-12 09:41:53 +07:00): pnpm typecheck — exit 0
