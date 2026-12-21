# Làm lộ rõ các tool kiểm tra giao diện (with-server, e2e-all, browser) cho agent

- **ID:** 20261219-215356-ui-check-tool-discoverability
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-19 21:53:56 +07:00
- **Updated:** 2026-12-19 22:19:35 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 5/5 met or waived |
| Required checks | 100% | 5/5 passed |
| Residual risks | 2 | r-details-shape: low, r-advisory-heuristic: low |

## Goal

Agent đề xuất check giao diện biết ngay harnix tool with-server/e2e-all/browser, định dạng script, mã thoát và Playwright có sẵn hay chưa, mà không phải đọc mã nguồn Harnix.

## Relevant paths

- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `src/core/tools`
- `src/core/workflow/exercise-advisory.ts`
- `src/skills/harnix-exercise`
- `src/skills/harnix-verify/references/tools.md`
- `src/templates/harnix/workflow.md`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +7 / -0 |
| `README.md` | modified | +26 / -25 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/tools/browser.ts` | modified | +6 / -0 |
| `src/core/tools/e2e-all.ts` | modified | +6 / -0 |
| `src/core/tools/help.ts` | added | - |
| `src/core/tools/run.ts` | modified | +2 / -1 |
| `src/core/tools/types.ts` | modified | +12 / -0 |
| `src/core/tools/with-server.ts` | modified | +7 / -0 |
| `src/core/workflow/exercise-advisory.ts` | modified | +11 / -5 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-exercise/references/detection.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/references/web.md` | modified | +1 / -0 |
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
| `src/templates/harnix/workflow.md` | modified | +1 / -1 |
| `test/unit/core/tools/help.test.ts` | added | - |
| `test/unit/core/workflow/exercise-advisory.test.ts` | modified | +27 / -0 |

## Acceptance criteria

- [x] `ac-1` (met): Reference web (và hàng web của detection) của harnix-exercise đưa with-server cùng e2e-all (và browser khi cần đăng nhập) lên đầu mục Tool order, kèm lệnh mẫu, nêu rõ cần gói playwright cho Node, tool không tự build, và vẫn dặn không cài khi chưa hỏi người dùng.
- [x] `ac-2` (met): harnix tool <tên> --help trả thêm trường tùy chọn details (example, format, exitCodes) cho e2e-all, browser và with-server, và requirements gồm từng gói trong requires với found true/false cùng lệnh cài, tính bằng tra cứu chỉ đọc sẵn có; danh mục harnix tool không tên giữ nguyên hình dạng cũ.
- [x] `ac-3` (met): Dòng Packaged tools của template workflow.md (và .harnix/workflow.md sau selfhost:sync) nêu rõ with-server, e2e-all, browser dùng cho kiểm tra giao diện, trong ngân sách token hiện có.
- [x] `ac-4` (met): Advisory ready/ready: tiêu chí giao diện hoặc trình duyệt chưa có check exercise nêu thêm harnix tool with-server, e2e-all và harnix skill harnix-exercise --reference web; vẫn chỉ là advisory, không đổi valid hay exit code.
- [x] `ac-5` (met): README, docs/HARNIX_PRD.md, CHANGELOG và phiên bản được đồng bộ một lần theo chính sách version; harnix-exercise có một dòng trỏ tới harnix-verify --reference tools; pnpm test:gates và pnpm test xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-19 22:18:28 +07:00)
- [x] `chk-tool-help` (focused): Help của tool có details và requirements — pass (2026-12-19 22:02:49 +07:00)
- [x] `chk-advisory` (focused): Advisory exercise gợi ý tool giao diện — pass (2026-12-19 22:02:54 +07:00)
- [x] `chk-gates` (focused): Cổng hợp đồng: skill, ngân sách token, docs — pass (2026-12-19 22:03:16 +07:00)
- [x] `check-static` (full): Lint và typecheck tĩnh — pass (2026-12-19 22:08:21 +07:00)

## Decisions

- **d-requires-lookup** — Không đổi ý nghĩa trường requires (vẫn là tên gói). Ghi chú gốc nói Playwright phải nằm trong node_modules của repo là chưa đúng: từ 2.46.0 tool còn tìm PLAYWRIGHT_MODULE_PATH, NODE_PATH và npm global; chỉ Playwright Python là không dùng được.
  - _Why:_ Đã đọc script-runner.ts, dependency-lookup và PRD; phần thiếu thật là --help không báo found/missing.
- **d-no-doctor** — Không thêm lệnh harnix tool --doctor và không thêm details vào danh mục không tên: requirements trong <name> --help đã trả lời repo nào thiếu gói, chạy ở từng repo.
  - _Why:_ Tránh thêm bề mặt công khai mới và giữ danh mục gọn token; --doctor có thể làm sau nếu audit cho thấy cần.
- **d-not-building** — NOT Building: không tự cài Playwright, không tự build trước e2e-all, không hook hay chạy tự động, không đổi hợp đồng exit code của tool.
  - _Why:_ AGENTS.md: Harnix không cài, không mạng ngầm; guide chỉ khuyên.
- **d-exercise-manual** — Bước verify chạy thật harnix tool e2e-all --help, harnix tool with-server --help và harnix skill harnix-exercise --reference web trên bản build, ghi evidence với summary mode: full; không có check exercise bắt buộc vì chưa có lệnh khẳng định ổn định.
  - _Why:_ Advisory exercise của ready dry-run nhắc đúng khoảng trống này; chọn minh bạch thay vì check giả.
- **trace-exercise-ui-tools** — mode: full. Bản build dist/cli.js: tool e2e-all --help có details và requirements (playwright found true); tool with-server --help có details; skill harnix-exercise --reference web có mục 0 Packaged tools.
  - _Why:_ Chạy thật thay cho check exercise bắt buộc (d-exercise-manual).

## Residual risks

- **r-details-shape** (low) — Thêm trường details/requirements vào JSON của <name> --help là thay đổi cộng thêm; test registry và golden có thể so khớp hình dạng cũ. (Mitigation: Chỉ thêm khi tool khai báo; chạy test:gates và test/unit/core/tools trước; không tái tạo golden để cho qua.)
- **r-advisory-heuristic** (low) — Advisory UI dựa trên từ khóa nên có thể nhắc nhầm hoặc bỏ sót. (Mitigation: Chỉ thông tin, dùng đúng bộ từ khóa OBSERVABLE hiện có, không chặn gate.)

## Evidence

- `chk-tool-help` — pass (2026-12-19 22:02:49 +07:00): pnpm exec vitest run test/unit/core/tools — exit 0
- `chk-advisory` — pass (2026-12-19 22:02:54 +07:00): pnpm exec vitest run test/unit/core/workflow/exercise-advisory.test.ts — exit 0
- `chk-gates` — pass (2026-12-19 22:03:16 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-19 22:18:28 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-static` — pass (2026-12-19 22:08:21 +07:00): pnpm lint — exit 0
