# Tool browser và e2e-all tìm được Playwright cài global

- **ID:** 20261213-201518-browser-playwright-global
- **Mode:** full
- **Epic:** 20261213-201514-agent-experience-audit-fixes
- **Status:** completed/finishing
- **Created:** 2026-12-13 20:15:18 +07:00
- **Updated:** 2026-12-13 23:34:31 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 3 | r-global-trust: medium, r-env-cross-platform: medium, r-manual-smoke: medium |

## Goal

harnix tool browser và e2e-all chạy được khi Playwright chỉ cài global (npm install -g playwright): tìm theo thứ tự cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH, thư mục npm global suy ra không cần chạy lệnh; Harnix vẫn không cài gì, không mạng; epic đóng bằng bản phát hành 2.46.0.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `src/core/tools/dependency-lookup.ts`
- `src/core/tools/script-runner.ts`
- `src/tools-scripts/browser.mjs`
- `src/utils/tool-process.ts`
- `test/unit/core/tools/browser.test.ts`
- `test/unit/core/tools/script-runner.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +3 / -3 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +2 / -1 |
| `docs/HARNIX_PRD.md` | modified | +3 / -3 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/metrics/skills.mjs` | modified | +32 / -3 |
| `src/commands/pretool-guard.ts` | added | - |
| `src/commands/pretool-hint.ts` | modified | +17 / -2 |
| `src/commands/workflow-flag-owners.ts` | modified | +4 / -0 |
| `src/commands/workflow-flags.ts` | modified | +7 / -4 |
| `src/core/tools/dependency-lookup.ts` | added | - |
| `src/core/tools/script-runner.ts` | modified | +36 / -18 |
| `src/core/verification/input-digest.ts` | modified | +4 / -1 |
| `src/core/workflow/plan-check-notice.ts` | added | - |
| `src/core/workflow/preflight.ts` | modified | +7 / -0 |
| `src/core/workflow/remove-check.ts` | modified | +4 / -1 |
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
| `src/tools-scripts/browser.mjs` | modified | +8 / -4 |
| `src/utils/check-runner.ts` | modified | +3 / -0 |
| `src/utils/tool-process.ts` | modified | +10 / -3 |
| `test/integration/commands/workflow-flag-owners.test.ts` | added | - |
| `test/integration/commands/workflow-handlers.test.ts` | modified | +5 / -1 |
| `test/unit/commands/pretool-guard.test.ts` | added | - |
| `test/unit/commands/pretool-hint.test.ts` | modified | +76 / -1 |
| `test/unit/core/tools/browser.test.ts` | modified | +12 / -2 |
| `test/unit/core/tools/dependency-lookup.test.ts` | added | - |
| `test/unit/core/tools/script-runner.test.ts` | modified | +33 / -1 |
| `test/unit/core/workflow/evidence-flags.test.ts` | modified | +13 / -0 |
| `test/unit/core/workflow/plan-check-notice.test.ts` | added | - |
| `test/unit/utils/tool-process.test.ts` | modified | +9 / -0 |
| `test/workflow/architecture.test.ts` | modified | +13 / -0 |
| `test/workflow/audit/metrics-accuracy.test.ts` | modified | +3 / -1 |
| `test/workflow/audit/metrics.test.ts` | modified | +2 / -1 |
| `test/workflow/audit/skill-cut.test.ts` | added | - |
| `test/workflow/behavior-snapshot.golden.json` | modified | +3 / -2 |

_(1 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Khi playwright có ở cả cwd và thư mục npm global, hàm tìm dependency trả bản ở cwd (nguồn 'cwd'), và 'harnix tool browser' dùng bản đó; hành vi hiện tại khi chỉ có ở cwd không đổi.
- [x] `ac-2` (met): Khi playwright chỉ có ở thư mục npm global (Windows: <APPDATA>/npm/node_modules; nơi khác: <prefix của node>/lib/node_modules, suy từ process.execPath và biến môi trường, không chạy 'npm root -g'), runScriptTool của tool browser không ném lỗi thiếu Playwright và truyền cho tiến trình con biến HARNIX_TOOL_DEP_PLAYWRIGHT chứa đường dẫn entry đã resolve.
- [x] `ac-3` (met): Biến môi trường PLAYWRIGHT_MODULE_PATH (thư mục node_modules chứa playwright) được tìm sau cwd, và mỗi mục của NODE_PATH được tìm sau đó, trước thư mục npm global suy ra.
- [x] `ac-4` (met): Khi không nơi nào có Playwright, lỗi nêu tên các loại nơi đã tìm (cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH, npm global), không có đường dẫn tuyệt đối, và Gợi ý có cả 'npm install --save-dev playwright' lẫn 'npm install -g playwright'; exit code giữ nguyên.
- [x] `ac-5` (met): Một ứng viên ngoài cwd chỉ được chấp nhận khi package.json của nó có name 'playwright' và realpath của entry đã resolve nằm trong thư mục ứng viên; ứng viên có symlink thoát ra ngoài hoặc tên gói khác bị bỏ qua như không tìm thấy; không có lệnh cài đặt, không mạng, không tiến trình con mới ngoài 'src/utils/tool-process.ts'.
- [x] `ac-6` (met): loadChromium của browser.mjs dùng đường dẫn trong HARNIX_TOOL_DEP_PLAYWRIGHT khi biến này có, nếu không thì tìm từ cwd như cũ; e2e-all dùng cùng đường nạp (qua browser.mjs) nên chạy được khi chỉ có Playwright global; ToolProcessOptions có thêm trường env tùy chọn gộp lên môi trường hiện tại và có test.
- [x] `ac-7` (met): docs/HARNIX_PRD.md (dòng nói Playwright được tìm từ thư mục làm việc) và đoạn 'Packaged tools' của AGENTS.md nêu thứ tự tìm mới; package.json lên 2.46.0 bằng 'pnpm version:sync 2.46.0 --fold-dev' gộp mọi mục 2.46.0-dev.N trong CHANGELOG.md thành một mục.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-13 23:34:00 +07:00)
- [x] `chk-tools` (focused): Test tool (script-runner, browser, dependency-lookup, tool-process) và kiến trúc — pass (2026-12-13 23:04:32 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh (CLI, tài liệu, golden, ngân sách token) — pass (2026-12-13 23:04:56 +07:00)
- [x] `check-static` (full): Lint (prettier và eslint) trên mã và test — pass (2026-12-13 23:20:22 +07:00)

## Decisions

- **d-infer-roots** — Suy thư mục npm global từ process.execPath và biến môi trường (APPDATA trên Windows, prefix của node nơi khác), không chạy 'npm root -g'.
  - _Why:_ Chạy npm cần tiến trình con thứ hai và có thể chậm hoặc chạm mạng; ranh giới tool chỉ cho tiến trình qua tool-process.ts. Trên máy này Playwright global nằm ở %APPDATA%/npm/node_modules (thư mục cạnh node.exe không có), nên quy tắc APPDATA/npm là bắt buộc.
- **d-env-handoff** — Runner tìm một lần rồi truyền đường dẫn entry cho script qua biến HARNIX_TOOL_DEP_PLAYWRIGHT; ToolProcessOptions thêm trường env tùy chọn.
  - _Why:_ Một logic tìm duy nhất ở TypeScript (dependency-lookup.ts) thay vì chép hai bản (script .mjs đóng gói không import được src); biến chỉ là kênh nội bộ giữa runner và script, không in ra.
- **d-e2e-follows** — e2e-all không sửa riêng: nó nạp Playwright qua browser.mjs nên theo cùng đường tìm.
  - _Why:_ src/tools-scripts/e2e-all.mjs import runPageScript từ browser.mjs và không resolve gói nào; chỉ requires của nó đi qua missingRequirements dùng lookup mới.
- **trace-door** — Cửa hai chiều: git revert khôi phục; Full vì đổi ranh giới nạp dependency của tool và ToolProcessOptions.
  - _Why:_ Không đổi schema, dữ liệu hay mã thoát; thêm đường tìm, không bỏ đường cũ.
- **trace-manual-smoke** — Smoke tay bản build (2.46.0): từ thư mục tạm không có node_modules, 'harnix tool browser text' tới server cục bộ đọc được trang khi có Playwright global (APPDATA/npm/node_modules); khi bỏ APPDATA thì lỗi nêu cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH, npm global kèm hai lệnh cài, không có đường dẫn.
  - _Why:_ Đóng risk r-manual-smoke bằng chạy thật, không bằng mock.

## Residual risks

- **r-global-trust** (medium) — Tripwire: một thư mục tên playwright ở nơi global bị ai đó thay bằng mã khác và được nạp bằng import(). Mitigation: chỉ nhận ứng viên có package.json name 'playwright' và realpath entry nằm trong thư mục ứng viên; chỉ các gốc suy từ node/npm đã cài hoặc biến người dùng tự đặt. Stop condition: nếu cần thêm gốc không suy được từ cài đặt node thì dừng và hỏi người dùng thay vì mở rộng.
- **r-env-cross-platform** (medium) — Tripwire: test xanh trên Windows nhưng sai trên Linux/macOS vì dấu phân cách NODE_PATH và lib/node_modules. Mitigation: hàm tìm nhận platform, env, execPath và hàm tồn tại được tiêm; test bảng cho win32, linux, darwin bằng thư mục tạm. Stop condition: không thể kiểm trên một nền tảng thì ghi rõ trong residual risk, không tuyên bố đã kiểm.
- **r-manual-smoke** (medium) — Tripwire: test đơn vị xanh nhưng 'harnix tool browser' thật vẫn báo thiếu Playwright trên máy chỉ có bản global. Mitigation: thêm một lần chạy tay 'harnix tool browser' (không cần mở trang thật, chỉ tới bước tìm gói) trên hồ sơ dùng một lần và ghi vào evidence. Stop condition: lần chạy tay thất bại thì replan trước khi finish.

## Evidence

- `chk-tools` — pass (2026-12-13 23:04:32 +07:00): pnpm vitest run test/unit/core/tools test/unit/utils/tool-process.test.ts test/workflow/architecture.test.ts — exit 0
- `chk-gates` — pass (2026-12-13 23:04:56 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-13 23:34:00 +07:00): pnpm test — exit 0 _(3 earlier reruns not shown; see task.json for full history)_
- `check-static` — pass (2026-12-13 23:20:22 +07:00): pnpm lint — exit 0
